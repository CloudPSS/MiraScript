from __future__ import annotations
from typing_extensions import TYPE_CHECKING
import math
import re
from decimal import Context, Decimal, ROUND_HALF_UP

from ..checker import is_number
from .string import to_string

if TYPE_CHECKING:
    from ..._vm.types import VmAny


def _format_number(num: int | float) -> str:
    if num == 0:
        return "0"

    value = float(num)
    magnitude = abs(value)
    if magnitude < 1000 and value.is_integer():
        return str(int(value))

    # repr 提供可往返的最短表示，六位有效数字则从原始浮点值舍入。
    shortest = Decimal(repr(value))
    rounded = Context(prec=6, rounding=ROUND_HALF_UP).create_decimal_from_float(value)
    if magnitude >= 1000 or magnitude < 0.001:
        mantissa, exponent = format(shortest, "e").split("e")
        scientific = mantissa.rstrip("0").rstrip(".") + "e" + exponent
        compact = format(rounded, ".5e")
        if len(scientific) < len(compact):
            compact = scientific
        if magnitude >= 1e21 or magnitude < 1e-6:
            return compact
    else:
        compact = format(rounded, "f")

    plain = format(shortest, "f").removesuffix(".0")
    return compact if len(compact) < len(plain) else plain


def to_format(value: VmAny, fmt: str | None = None) -> str:
    fmt = fmt.strip() if fmt is not None else ""

    if is_number(value):
        if not math.isfinite(value):
            return to_string(value)
        r = re.match(r"^\.\d+$", fmt)
        if r:
            ff = float(fmt[1:])
            if ff < 0:
                ff = 0
            elif ff > 100:
                ff = 100
            return format(value, f".{math.trunc(ff)}f")
        else:
            return _format_number(value)
    return to_string(value)
