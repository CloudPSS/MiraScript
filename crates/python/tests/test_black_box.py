"""
MiraScript 黑盒测试

遍历 tests/ 下所有 .mira 文件，注入辅助函数后在 VM 中执行。
每个 .mira 文件对应一个参数化测试用例。
"""

from __future__ import annotations
from typing_extensions import TYPE_CHECKING
from concurrent.futures import ThreadPoolExecutor
from os import environ
from pathlib import Path

import pytest

from mirascript import compile as mira_compile, config_checkpoint
from .black_box import make_vm_helpers

# 并行 workers 数
MAX_WORKERS = int(environ.get("MAX_WORKERS", "2"))

# 跳过大型文件
SKIP_HUGE = environ.get("SKIP_HUGE", "0") != "0"

if TYPE_CHECKING:
    from .black_box import TimeoutFns


def _run_mira_file(
    mira_path: Path,
) -> TimeoutFns:
    """编译并执行单个 .mira 测试文件。"""
    code = mira_path.read_text(encoding="utf-8")

    script, _ = mira_compile(code, filename=mira_path)
    if script is None:
        raise AssertionError("Compilation failed, no script generated")

    timeout_fns, context = make_vm_helpers()
    script(context)
    return timeout_fns


def _run_timeout_fns(timeout_fns: TimeoutFns) -> None:
    """执行超时回调函数，确保它们抛出 RuntimeError。"""
    for fn, _ in timeout_fns:
        with pytest.raises(RuntimeError, match="Execution timed out"):
            fn()


def test_mira_file(mira_file: Path) -> None:
    """执行单个 Mira 测试文件。"""
    is_huge = mira_file.stem.endswith("_huge")
    if is_huge and SKIP_HUGE:
        pytest.skip("Skipping huge test file")

    config_checkpoint(300 if is_huge else 10)
    try:
        if MAX_WORKERS > 0:
            with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
                workers = [
                    pool.submit(_run_mira_file, mira_file) for _ in range(MAX_WORKERS)
                ]
                timeout_fns = _run_mira_file(mira_file)
                for worker in workers:
                    timeout_fns.extend(worker.result())
        else:
            timeout_fns = _run_mira_file(mira_file)
    finally:
        # 检查点配置由各线程共享，必须等工作线程退出后再恢复。
        config_checkpoint()
    _run_timeout_fns(timeout_fns)
