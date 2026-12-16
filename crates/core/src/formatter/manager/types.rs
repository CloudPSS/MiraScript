use std::fmt;

use pretty::{BoxDoc, Render, RenderAnnotated};

use crate::formatter::FormatOptions;

#[derive(Debug, Clone)]
pub(crate) enum FormatAnnotation {
    SourceText,
    SourceLine(usize, &'static str),
}

pub(crate) type FormatDoc = BoxDoc<'static, FormatAnnotation>;

pub(crate) trait Formattable {
    fn format(&self, formatter: &FormatManager) -> FormatDoc;
}

impl<T: Formattable> Formattable for Box<T> {
    fn format(&self, formatter: &FormatManager) -> FormatDoc {
        self.as_ref().format(formatter)
    }
}

impl<T: Formattable> Formattable for Option<T> {
    fn format(&self, formatter: &FormatManager) -> FormatDoc {
        self.as_ref()
            .map_or_else(FormatManager::nil, |value| value.format(formatter))
    }
}

#[derive(Debug)]
pub(crate) struct FormatManager<'o> {
    pub(super) options: &'o FormatOptions,
    pub line_ending: &'static str,
}

impl<'o> FormatManager<'o> {
    pub fn new(options: &'o FormatOptions, source: &str) -> Self {
        let line_ending = if source.contains("\r\n") {
            "\r\n"
        } else {
            "\n"
        };
        Self {
            options,
            line_ending,
        }
    }

    pub fn nil() -> FormatDoc {
        BoxDoc::nil()
    }

    pub fn text(&self, text: impl Into<String>) -> FormatDoc {
        BoxDoc::text(text.into())
    }

    pub fn source_text(&self, text: &str) -> FormatDoc {
        let text = text.to_owned();
        BoxDoc::nesting(move |nesting| source_text_doc(&text, nesting))
    }

    pub fn space(&self) -> FormatDoc {
        BoxDoc::space()
    }

    pub fn line(&self) -> FormatDoc {
        BoxDoc::line()
    }

    pub fn line_(&self) -> FormatDoc {
        BoxDoc::line_()
    }

    pub fn hardline(&self) -> FormatDoc {
        BoxDoc::hardline()
    }

    pub fn minimum_inline(
        &self,
        inline: FormatDoc,
        normal: FormatDoc,
        minimum_width: usize,
    ) -> FormatDoc {
        let inline_text = self.render(inline.clone(), 0);
        if inline_text.contains(['\r', '\n']) || inline_text.chars().count() > minimum_width {
            return normal;
        }
        let line_width = self.options.line_width;
        FormatDoc::column(move |column| {
            let available = line_width.saturating_sub(column);
            if line_width >= minimum_width * 2 && available < minimum_width {
                inline.clone()
            } else {
                normal.clone()
            }
        })
    }

    pub fn indent(&self, doc: FormatDoc) -> FormatDoc {
        doc.nest(self.options.tab_size as isize)
    }

    pub fn concat<I>(&self, docs: I) -> FormatDoc
    where
        I: IntoIterator<Item = FormatDoc>,
    {
        docs.into_iter().fold(Self::nil(), FormatDoc::append)
    }

    pub fn join<I>(&self, docs: I, separator: FormatDoc) -> FormatDoc
    where
        I: IntoIterator<Item = FormatDoc>,
    {
        BoxDoc::intersperse(docs, separator)
    }

    pub fn render(&self, doc: FormatDoc, initial_column: usize) -> String {
        let prefix = " ".repeat(initial_column);
        let doc = if initial_column == 0 {
            doc
        } else {
            // 这个前缀只用于让 pretty renderer 从节点的实际源码列开始计算。
            // 将它标记为受保护文本，避免节点以 hardline 开头时在移除前被行末清理掉。
            self.source_text(&prefix)
                .append(doc.nest(initial_column as isize))
        };
        let mut rendered = AnnotatedString::default();
        doc.render_raw(self.options.line_width, &mut rendered)
            .expect("rendering into String cannot fail");
        let mut rendered = rendered.finish(self.options, self.line_ending);
        if initial_column != 0 {
            debug_assert!(rendered.starts_with(&prefix));
            rendered.drain(..prefix.len());
        }
        rendered
    }
}

fn source_text_doc(mut text: &str, nesting: usize) -> FormatDoc {
    let literal = |s: &str| BoxDoc::text(s.to_owned()).annotate(FormatAnnotation::SourceText);
    let mut doc = BoxDoc::nil();
    while let Some(end) = text.find(['\r', '\n']) {
        let (line, rest) = text.split_at(end);
        let ending = if rest.starts_with("\r\n") {
            "\r\n"
        } else if rest.starts_with('\r') {
            "\r"
        } else {
            "\n"
        };
        doc = doc
            .append(
                BoxDoc::text(line.to_owned())
                    .annotate(FormatAnnotation::SourceLine(line.len(), ending)),
            )
            .append(BoxDoc::hardline());
        text = &rest[ending.len()..];
    }
    doc.append(literal(text)).nest(-(nesting as isize))
}

#[derive(Default)]
struct AnnotatedString {
    text: String,
    protected: Vec<bool>,
    source_depth: usize,
    source_breaks: Vec<(usize, &'static str)>,
}

impl AnnotatedString {
    fn finish(self, options: &FormatOptions, line_ending: &str) -> String {
        let mut output = String::with_capacity(self.text.len());
        let mut breaks = self.source_breaks.into_iter().peekable();
        let mut start = 0;
        for index in self
            .text
            .match_indices('\n')
            .map(|(index, _)| index)
            .chain([self.text.len()])
        {
            let mut end = index;
            while end > start
                && matches!(self.text.as_bytes()[end - 1], b' ' | b'\t' | b'\r')
                && !self.protected[end - 1]
            {
                end -= 1;
            }
            if !options.use_spaces {
                let indent = (start..end)
                    .take_while(|&i| self.text.as_bytes()[i] == b' ' && !self.protected[i])
                    .count();
                let tabs = indent / options.tab_size;
                output.extend(std::iter::repeat_n('\t', tabs));
                start += tabs * options.tab_size;
            }
            output.push_str(&self.text[start..end]);
            if index < self.text.len() {
                let ending = breaks
                    .next_if(|&(offset, _)| offset == index)
                    .map_or(line_ending, |(_, ending)| ending);
                output.push_str(ending);
            }
            start = index + 1;
        }
        output
    }
}

impl Render for AnnotatedString {
    type Error = fmt::Error;

    fn write_str(&mut self, text: &str) -> Result<usize, Self::Error> {
        self.text.push_str(text);
        self.protected
            .extend(std::iter::repeat_n(self.source_depth > 0, text.len()));
        Ok(text.len())
    }

    fn fail_doc(&self) -> Self::Error {
        fmt::Error
    }
}

impl RenderAnnotated<'_, FormatAnnotation> for AnnotatedString {
    fn push_annotation(&mut self, annotation: &FormatAnnotation) -> Result<(), Self::Error> {
        self.source_depth += 1;
        if let FormatAnnotation::SourceLine(len, ending) = annotation {
            self.source_breaks.push((self.text.len() + len, ending));
        }
        Ok(())
    }

    fn pop_annotation(&mut self) -> Result<(), Self::Error> {
        debug_assert!(self.source_depth > 0);
        self.source_depth -= 1;
        Ok(())
    }
}
