use mirascript_vm::{MiraModule, Runtime, mira};

#[mira]
mod api {
    #[cfg(any())]
    #[mira]
    fn hidden() -> usize {
        0
    }

    #[mira]
    const FIRST: usize = 11;

    #[mira]
    #[cfg_attr(all(), cfg(any()))]
    const OMITTED: usize = 0;

    #[cfg(any())]
    #[mira(use = "second")]
    const ALTERNATE: usize = 0;

    #[cfg(all())]
    #[mira(use = "second")]
    fn visible() -> usize {
        22
    }

    #[cfg(any())]
    #[mira]
    mod disabled {}

    #[mira]
    mod inner {
        #[cfg(any())]
        #[mira]
        const MISSING: usize = 0;

        #[mira]
        const THIRD: usize = 33;
    }
}

fn main() {
    assert_eq!(API.len(), 3);
    for (index, key) in ["FIRST", "second", "inner"].into_iter().enumerate() {
        assert_eq!(API.key(index).unwrap(), key);
        assert_eq!(API.index_of(key), Some(index));
    }
    for key in ["hidden", "OMITTED", "disabled"] {
        assert_eq!(API.index_of(key), None);
    }
    let mut runtime = Runtime::new();
    runtime.insert_global("api", API).unwrap();
    assert_eq!(
        runtime
            .eval("api.FIRST + api.second() + api.inner.THIRD")
            .unwrap(),
        66.into()
    );
}
