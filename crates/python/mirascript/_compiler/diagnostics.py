from __future__ import annotations
from io import BytesIO
from typing_extensions import TypeAlias, Literal, ClassVar
from dataclasses import dataclass, field

DiagnosticLevel: TypeAlias = Literal[
    "Error", "Warning", "Info", "Hint", "Reference", "SourceMap", "Unknown"
]


@dataclass(frozen=True)
class DiagnosticPosition:
    """源码位置。行号和 UTF-8 字节列号从 1 开始，结束位置不包含在范围内。"""

    start_line: int = field()
    """起始行号"""
    start_column: int = field()
    """起始 UTF-8 字节列号"""
    end_line: int = field()
    """结束行号"""
    end_column: int = field()
    """结束 UTF-8 字节列号"""


class _DiagnosticSource:
    """同一次编译的诊断共享源码，首次显示时才按行拆分 UTF-8 字节。"""

    def __init__(self, source: str):
        self._data: str | list[bytes] = source

    def character_column(self, line: int, column: int) -> int:
        if column == 1:
            return column
        if isinstance(self._data, str):
            self._data = list(BytesIO(self._data.encode("utf-8")))
        return len(self._data[line - 1][: column - 1].decode("utf-8")) + 1


@dataclass(frozen=True)
class Diagnostic(DiagnosticPosition):
    """字段和 repr 使用字节列号，str 显示字符列号。"""

    _cache: ClassVar[dict[int, tuple[str, str, str]]] = {}

    code: int = field()
    """诊断代码"""
    level: DiagnosticLevel = field(init=False, compare=False)
    """诊断级别"""
    name: str = field(init=False, compare=False)
    """诊断名称"""
    message: str = field(init=False, compare=False)
    """诊断消息"""
    _source: _DiagnosticSource | None = field(default=None, repr=False, compare=False)

    def __post_init__(self):
        if self.code == 12000:
            object.__setattr__(self, "level", "SourceMap")
            object.__setattr__(self, "name", "SourceMap")
            object.__setattr__(self, "message", "Source map entry")
            return
        info = Diagnostic._cache.get(self.code)
        if info is None:
            try:
                from .core import get_diagnostic_message

                info = get_diagnostic_message(self.code)
                Diagnostic._cache[self.code] = info
            except Exception:
                info = (
                    "Unknown",
                    f"{self.code}",
                    "Unknown diagnostic code",
                )
            Diagnostic._cache[self.code] = info
        object.__setattr__(self, "level", info[0])
        object.__setattr__(self, "name", info[1])
        object.__setattr__(self, "message", info[2])

    def __repr__(self) -> str:
        start = f"({self.start_line}, {self.start_column})"
        end = f"({self.end_line}, {self.end_column})"
        return f"Diagnostic(code={self.code}, level={self.level}, name={self.name}, start={start}, end={end})"

    def __str__(self) -> str:
        start, end = self.start_column, self.end_column
        if self._source is not None:
            start = self._source.character_column(self.start_line, start)
            end = self._source.character_column(self.end_line, end)
        return (
            f"[{self.level}] {self.message} ({self.name}) at "
            f"{self.start_line}:{start} - {self.end_line}:{end}"
        )


@dataclass(frozen=True)
class SourceMapEntry(DiagnosticPosition):
    """源映射信息"""


def decode_diagnostics(
    diagnostics: list[int],
    source: str,
) -> tuple[list[Diagnostic], list[SourceMapEntry]]:
    """
    解析诊断信息

    Args:
        diagnostics (list[int]): 诊断信息列表，包含 [start_line, start_column, end_line, end_column, code]
        source (str): 编译时的原始源码

    Returns:
        tuple[list[Diagnostic], list[SourceMapEntry]]: 解析后的诊断信息列表和源映射信息列表
    """
    diagnostic_source = None if source.isascii() else _DiagnosticSource(source)
    diagnostics_list: list[Diagnostic] = []
    source_map_list: list[SourceMapEntry] = []
    for i in range(0, len(diagnostics), 5):
        code = diagnostics[i + 4]
        if code == 12000:
            source_map_list.append(
                SourceMapEntry(
                    start_line=diagnostics[i],
                    start_column=diagnostics[i + 1],
                    end_line=diagnostics[i + 2],
                    end_column=diagnostics[i + 3],
                )
            )
        else:
            diagnostics_list.append(
                Diagnostic(
                    start_line=diagnostics[i],
                    start_column=diagnostics[i + 1],
                    end_line=diagnostics[i + 2],
                    end_column=diagnostics[i + 3],
                    code=code,
                    _source=diagnostic_source,
                )
            )
    return diagnostics_list, source_map_list
