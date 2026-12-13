//! Packed RGBA resources matching the light and dark dictionaries in src/styles.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Theme {
    pub background: u32,
    pub text: u32,
    pub secondary: u32,
    pub stroke: u32,
    pub control: u32,
    pub hover: u32,
    pub pressed: u32,
    pub accent: u32,
    pub on_accent: u32,
}

impl Theme {
    pub const LIGHT: Self = Self {
        background: 0xf3f3f3ff,
        text: 0x000000e4,
        secondary: 0x0000009e,
        stroke: 0x0000000f,
        control: 0xffffffb3,
        hover: 0xf9f9f980,
        pressed: 0xf9f9f94d,
        accent: 0x005fb8ff,
        on_accent: 0xffffffff,
    };
    pub const DARK: Self = Self {
        background: 0x202020ff,
        text: 0xffffffff,
        secondary: 0xffffffc9,
        stroke: 0xffffff12,
        control: 0xffffff0f,
        hover: 0xffffff15,
        pressed: 0xffffff08,
        accent: 0x60cdffff,
        on_accent: 0x000000ff,
    };
}
