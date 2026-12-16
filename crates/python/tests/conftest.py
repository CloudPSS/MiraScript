"""
pytest 共享 fixtures 与配置
"""

from __future__ import annotations

import logging
import sys
from pathlib import Path

import pytest

from mirascript import compile as mira_compile, config_checkpoint

# Mira 测试用例目录
TEST_DIR = (Path(__file__) / "../../../../tests").resolve()
# 示例 .mira 文件目录
EXAMPLES_DIR = (Path(__file__) / "../../../../examples").resolve()


@pytest.fixture(scope="session", autouse=True)
def _setup_mirascript():
    """全局初始化 MiraScript 环境。"""
    logging.basicConfig(level=logging.DEBUG)
    sys.setrecursionlimit(10000)
    if mira_compile is None:
        pytest.skip("mirascript Python API not available")


@pytest.fixture(scope="function", autouse=True)
def _reset_checkpoint():
    """在每个测试函数前重置检查点配置。"""
    config_checkpoint()


def pytest_generate_tests(metafunc: pytest.Metafunc):
    """动态生成黑盒测试参数：为每个 .mira 文件生成一条用例。"""
    if "mira_file" in metafunc.fixturenames:
        files = sorted(path for path in TEST_DIR.rglob("*.mira") if path.is_file())
        metafunc.parametrize(
            "mira_file", files, ids=[p.relative_to(TEST_DIR).as_posix() for p in files]
        )
