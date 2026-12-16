use std::collections::HashMap;

use quote::{ToTokens, format_ident, quote};
use syn::{Attribute, Error, Item, ItemMod, LitStr, Result};

use super::{
    Context, Expanded, Export, Options, expand_const::expand as expand_const,
    expand_fn::expand as expand_fn, utils::*,
};

pub fn expand(item: ItemMod, options: Options, parent: Option<&Context>) -> Result<Expanded> {
    let ident = &item.ident;
    let rust_name = rust_name(ident);
    let full_name = options
        .rename
        .as_ref()
        .map(LitStr::value)
        .unwrap_or_else(|| {
            parent
                .map(|parent| format!("{}.{}", parent.full_name, rust_name))
                .unwrap_or_else(|| rust_name.clone())
        });
    let export_name = options
        .use_name
        .as_ref()
        .map(LitStr::value)
        .unwrap_or_else(|| rust_name.clone());
    let const_ident = options
        .const_name
        .clone()
        .unwrap_or_else(|| upper_ident(ident));
    let krate = options.crate_path(parent);
    let context = Context {
        full_name: full_name.clone(),
        crate_path: krate.clone(),
    };
    let Some((_, items)) = &item.content else {
        return Err(Error::new_spanned(
            item,
            "`#[mira]` requires an inline module",
        ));
    };

    let mut expanded_items = Vec::with_capacity(items.len());
    let mut expanded_errors = Vec::new();
    let mut exports = Vec::new();
    for child in items.iter().cloned() {
        match expand_child(child, &context) {
            Ok(expanded) => {
                if let Some(export) = expanded.export {
                    exports.push(export);
                }
                expanded_items.push(expanded.tokens);
            }
            Err(err) => {
                expanded_errors.push(err);
            }
        }
    }
    if !expanded_errors.is_empty() {
        let mut first = expanded_errors.remove(0);
        for err in expanded_errors {
            first.combine(err);
        }
        return Err(first);
    }
    reject_duplicate_exports(&exports)?;

    let attrs = &item.attrs;
    let vis = &item.vis;
    let unsafety = &item.unsafety;
    let cfg = conditional_attrs(attrs);
    let hidden = format_ident!("__MiraModule_{rust_name}", span = ident.span());
    let module_name = LitStr::new(&full_name, ident.span());
    let conditions: Vec<_> = exports.iter().map(|export| &export.cfg).collect();
    let keys: Vec<_> = exports
        .iter()
        .map(|export| LitStr::new(&export.key, export.span))
        .collect();
    let accessors: Vec<_> = exports.iter().map(|export| &export.accessor).collect();
    let indices: Vec<_> = (0..exports.len())
        .map(|index| format_ident!("ENTRY_{index}"))
        .collect();

    // Rust assigns dense discriminants after evaluating cfg. Expose them as
    // associated constants so we can use them in patterns as well as expressions.
    let tokens = quote! {
        #(#attrs)*
        #vis #unsafety mod #ident {
            #(#expanded_items)*

            #[doc(hidden)]
            #[allow(non_camel_case_types)]
            pub struct #hidden;

            const _: () = {
                #[allow(non_camel_case_types)]
                enum Index {
                    #(#conditions #indices,)*
                    Count,
                }

                impl #hidden {
                    const LEN: usize = Index::Count as usize;
                    #(#conditions const #indices: usize = Index::#indices as usize;)*
                }
            };

            impl #krate::MiraModule for #hidden {
                fn name(&self) -> &str {
                    #module_name
                }

                fn len(&self) -> usize {
                    Self::LEN
                }

                #[deny(unreachable_patterns)]
                fn index_of(&self, key: &str) -> ::core::option::Option<usize> {
                    match key {
                        #(#conditions #keys => ::core::option::Option::Some(Self::#indices),)*
                        _ => ::core::option::Option::None,
                    }
                }

                fn key(&self, index: usize) -> #krate::Result<&str> {
                    match index {
                        #(#conditions Self::#indices => ::core::result::Result::Ok(#keys),)*
                        _ => ::core::result::Result::Err(#krate::MiraError::runtime(
                            #krate::RuntimeErrorKind::MissingIndexOrField,
                        )),
                    }
                }

                fn get(
                    &self,
                    _self_handle: #krate::MiraHandle<dyn #krate::MiraModule>,
                    _runtime: &#krate::Runtime,
                    index: usize,
                ) -> #krate::Result<#krate::MiraManageable> {
                    match index {
                        #(#conditions Self::#indices => ::core::result::Result::Ok(
                            ::core::convert::Into::<#krate::MiraManageable>::into(#accessors),
                        ),)*
                        _ => ::core::result::Result::Err(#krate::MiraError::runtime(
                            #krate::RuntimeErrorKind::MissingIndexOrField,
                        )),
                    }
                }
            }

            impl ::core::convert::From<#hidden> for #krate::MiraManageable {
                fn from(value: #hidden) -> Self {
                    #krate::MiraManageable::from_module(value)
                }
            }
        }

        #(#cfg)*
        #[doc = concat!("MiraScript module value for [`", stringify!(#ident), "`].")]
        #[allow(non_upper_case_globals)]
        #vis const #const_ident: #ident::#hidden = #ident::#hidden;
    };

    Ok(Expanded {
        tokens,
        export: parent.map(|_| Export {
            cfg: quote!(#(#cfg)*),
            key: export_name,
            accessor: quote!(#const_ident),
            span: ident.span(),
        }),
    })
}

fn expand_child(mut item: Item, parent: &Context) -> Result<Expanded> {
    let options = match item_attrs_mut(&mut item) {
        Some(attrs) => Options::parse_from_attrs(attrs)?,
        None => None,
    };
    let Some(options) = options else {
        return Ok(Expanded {
            tokens: item.into_token_stream(),
            export: None,
        });
    };
    match item {
        Item::Fn(item) => expand_fn(item, options, Some(parent)),
        Item::Mod(item) => expand(item, options, Some(parent)),
        Item::Const(item) => expand_const(item, options, parent),
        item => Err(Error::new_spanned(
            item,
            "a `#[mira]` module can export functions, constants, and inline modules",
        )),
    }
}

fn item_attrs_mut(item: &mut Item) -> Option<&mut Vec<Attribute>> {
    use syn::Item::*;

    Some(match item {
        Const(x) => &mut x.attrs,
        Enum(x) => &mut x.attrs,
        ExternCrate(x) => &mut x.attrs,
        Fn(x) => &mut x.attrs,
        ForeignMod(x) => &mut x.attrs,
        Impl(x) => &mut x.attrs,
        Macro(x) => &mut x.attrs,
        Mod(x) => &mut x.attrs,
        Static(x) => &mut x.attrs,
        Struct(x) => &mut x.attrs,
        Trait(x) => &mut x.attrs,
        TraitAlias(x) => &mut x.attrs,
        Type(x) => &mut x.attrs,
        Union(x) => &mut x.attrs,
        Use(x) => &mut x.attrs,
        Verbatim(_) => return None,
        _ => return None,
    })
}

fn reject_duplicate_exports(exports: &[Export]) -> Result<()> {
    let mut seen = HashMap::new();
    let mut combined: Option<Error> = None;
    // Conditional exports can be mutually exclusive. The generated index_of
    // match rejects duplicate keys that remain after cfg expansion.
    for export in exports.iter().filter(|export| export.cfg.is_empty()) {
        if let Some(previous) = seen.insert(export.key.as_str(), export.span) {
            let mut error = Error::new(
                export.span,
                format!("duplicate Mira module export `{}`", export.key),
            );
            error.combine(Error::new(previous, "first exported with this name here"));
            if let Some(combined) = &mut combined {
                combined.combine(error);
            } else {
                combined = Some(error);
            }
        }
    }
    match combined {
        Some(error) => Err(error),
        None => Ok(()),
    }
}
