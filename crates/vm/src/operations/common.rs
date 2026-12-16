use super::*;

pub(crate) fn display(runtime: &mut Runtime, value: MiraValue) -> String {
    let type_name = value.type_name();
    inner_to_string(runtime, value, true).unwrap_or_else(|_| format!("<{type_name}>"))
}

pub(crate) fn format_value(
    runtime: &mut Runtime,
    value: MiraValue,
    format: Option<&str>,
) -> Result<String> {
    let format = format.unwrap_or_default().trim();
    if let Some(value) = value.as_number() {
        if !value.is_finite() {
            return Ok(number_to_string(value, false));
        }
        if let Some(digits) = format.strip_prefix('.').filter(|digits| {
            !digits.is_empty() && digits.bytes().all(|digit| digit.is_ascii_digit())
        }) {
            let digits = digits.parse::<usize>().unwrap_or(100).min(100);
            return Ok(format!("{:.*}", digits, value));
        }
        if value == 0.0 {
            return Ok("0".into());
        }
        let plain = number_to_string(value, false);
        let compact = if value.abs() >= 1000.0 || value.abs() < 0.001 {
            let shortest = javascript_exponent(format!("{value:e}"));
            let precision = javascript_exponent(six_significant_digits(value, true));
            if shortest.len() < precision.len() {
                shortest
            } else {
                precision
            }
        } else {
            six_significant_digits(value, false)
        };
        return Ok(if compact.len() < plain.len() {
            compact
        } else {
            plain
        });
    }
    to_string(runtime, value)
}

fn six_significant_digits(value: f64, scientific: bool) -> String {
    // Use the rounded exponent: 999.999999 becomes 1000.00.
    let rounded = format!("{value:.5e}");
    let exponent: i32 = rounded.split_once('e').unwrap().1.parse().unwrap();

    // JS rounds exact ties away from zero, Rust rounds to even. A tie means
    // 2 * |value| / 10^(exponent - 5) is an odd integer. Scale by the power
    // of two exactly; multiplying by powers of five cannot change parity.
    let scaled = libm::scalbn(value.abs(), 6 - exponent);
    let tie = scaled % 2.0 == 1.0 && (exponent <= 5 || scaled % 5.0_f64.powi(exponent - 5) == 0.0);
    let value = if tie {
        value.abs().next_up().copysign(value)
    } else {
        value
    };
    if !scientific {
        format!("{:.*}", (5 - exponent) as usize, value)
    } else if tie {
        format!("{value:.5e}")
    } else {
        rounded
    }
}

pub(super) fn javascript_exponent(value: String) -> String {
    let Some((mantissa, exponent)) = value.split_once('e') else {
        return value;
    };
    if exponent.starts_with('-') || exponent.starts_with('+') {
        value
    } else {
        format!("{mantissa}e+{exponent}")
    }
}
