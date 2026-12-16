from pathlib import Path
from threading import current_thread

import pytest

from mirascript._vm.operations import cp
from . import test_black_box as runner


@pytest.mark.parametrize("fail_in_worker", [True, False])
def test_run_failure_is_reported_and_config_reset(
    monkeypatch: pytest.MonkeyPatch, fail_in_worker: bool
):
    parent = current_thread()

    def run(_path):
        if (current_thread() is not parent) == fail_in_worker:
            raise AssertionError("script failed")
        return []

    monkeypatch.setattr(runner, "MAX_WORKERS", 1)
    monkeypatch.setattr(runner, "_run_mira_file", run)
    with pytest.raises(AssertionError, match="script failed"):
        runner.test_mira_file(Path("worker.mira"))
    assert cp.cp_timeout == cp.CP_DEFAULT_TIMEOUT


@pytest.mark.parametrize("workers", [0, 2])
def test_all_timeout_callbacks_run_after_reset(
    monkeypatch: pytest.MonkeyPatch, workers: int
):
    callbacks = []

    def timeout():
        callbacks.append(cp.cp_timeout)
        raise RuntimeError("Execution timed out")

    monkeypatch.setattr(runner, "MAX_WORKERS", workers)
    monkeypatch.setattr(runner, "_run_mira_file", lambda path: [(timeout, "")])
    runner.test_mira_file(Path("timeout.mira"))
    assert callbacks == [cp.CP_DEFAULT_TIMEOUT] * (workers + 1)
