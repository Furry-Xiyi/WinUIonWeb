//! Fluent controls composed from GPUI elements. State belongs to the parent view.
mod markup;
mod progress;
mod theme;
mod xaml;
use gpui::{
    App, ClickEvent, Div, ElementId, FontWeight, SharedString, Stateful, Window, div, prelude::*,
    px, relative, rgba,
};
use progress::fraction;
pub use theme::Theme;
pub use xaml::Xaml;

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub enum Orientation {
    #[default]
    Vertical,
    Horizontal,
}

pub fn stack_panel(axis: Orientation, spacing: f32) -> Div {
    div()
        .flex()
        .gap(px(spacing))
        .when(axis == Orientation::Vertical, |panel| panel.flex_col())
}

pub fn wrap_panel(spacing: f32) -> Div {
    stack_panel(Orientation::Horizontal, spacing).flex_wrap()
}

#[derive(Clone, Copy, Default)]
pub enum TextStyle {
    Caption,
    #[default]
    Body,
    Subtitle,
    Title,
}

#[derive(Clone, Copy, Default)]
pub enum ButtonStyle {
    #[default]
    Standard,
    Accent,
}

type Click = dyn Fn(&ClickEvent, &mut Window, &mut App);

#[derive(IntoElement)]
pub struct Button {
    id: ElementId,
    theme: Theme,
    label: SharedString,
    style: ButtonStyle,
    enabled: bool,
    listener: Option<Box<Click>>,
}

impl Button {
    pub fn style(mut self, style: ButtonStyle) -> Self {
        self.style = style;
        self
    }
    pub fn enabled(mut self, enabled: bool) -> Self {
        self.enabled = enabled;
        self
    }
    pub fn on_click(
        mut self,
        listener: impl Fn(&ClickEvent, &mut Window, &mut App) + 'static,
    ) -> Self {
        self.listener = Some(Box::new(listener));
        self
    }
}

impl RenderOnce for Button {
    fn render(self, _: &mut Window, _: &mut App) -> impl IntoElement {
        let t = self.theme;
        let (fill, text, hover, pressed) = match self.style {
            ButtonStyle::Standard => (t.control, t.text, t.hover, t.pressed),
            ButtonStyle::Accent => (
                t.accent,
                t.on_accent,
                (t.accent & !255) | 230,
                (t.accent & !255) | 204,
            ),
        };
        let base = div()
            .id(self.id)
            .flex()
            .items_center()
            .justify_center()
            .min_h(px(32.))
            .px(px(11.))
            .py(px(5.))
            .rounded(px(4.))
            .border_1()
            .border_color(rgba(t.stroke))
            .bg(rgba(fill))
            .text_color(rgba(text))
            .text_size(px(14.))
            .line_height(px(20.))
            .child(self.label);
        if !self.enabled {
            return base.opacity(0.45);
        }
        base.hover(move |s| s.bg(rgba(hover)))
            .active(move |s| s.bg(rgba(pressed)))
            .when_some(self.listener, |button, listener| button.on_click(listener))
    }
}

impl Theme {
    pub fn page(self) -> Div {
        div()
            .size_full()
            .bg(rgba(self.background))
            .text_color(rgba(self.text))
            .text_size(px(14.))
    }
    pub fn border(self) -> Div {
        div()
            .rounded(px(8.))
            .border_1()
            .border_color(rgba(self.stroke))
            .bg(rgba(self.control))
    }
    pub fn text_block(self, value: impl Into<SharedString>, style: TextStyle) -> Div {
        let (size, height) = match style {
            TextStyle::Caption => (12., 16.),
            TextStyle::Body => (14., 20.),
            TextStyle::Subtitle => (20., 28.),
            TextStyle::Title => (28., 36.),
        };
        div()
            .text_size(px(size))
            .line_height(px(height))
            .text_color(rgba(self.text))
            .when(
                matches!(style, TextStyle::Subtitle | TextStyle::Title),
                |s| s.font_weight(FontWeight::SEMIBOLD),
            )
            .child(value.into())
    }
    pub fn button(self, id: impl Into<ElementId>, label: impl Into<SharedString>) -> Button {
        Button {
            id: id.into(),
            theme: self,
            label: label.into(),
            style: ButtonStyle::default(),
            enabled: true,
            listener: None,
        }
    }
    /// Controlled switch. Attach an on_click listener to update the parent view.
    pub fn toggle_switch(
        self,
        id: impl Into<ElementId>,
        label: impl Into<SharedString>,
        checked: bool,
    ) -> Stateful<Div> {
        div()
            .id(id)
            .flex()
            .items_center()
            .gap(px(8.))
            .text_color(rgba(self.text))
            .child(
                div()
                    .flex()
                    .items_center()
                    .w(px(40.))
                    .h(px(20.))
                    .px(px(3.))
                    .rounded(px(10.))
                    .border_1()
                    .border_color(rgba(self.secondary))
                    .when(checked, |s| {
                        s.justify_end()
                            .bg(rgba(self.accent))
                            .border_color(rgba(self.accent))
                    })
                    .child(div().size(px(12.)).rounded(px(6.)).bg(rgba(if checked {
                        self.on_accent
                    } else {
                        self.secondary
                    }))),
            )
            .child(label.into())
    }
    pub fn progress_bar(self, value: f32, minimum: f32, maximum: f32) -> Div {
        div()
            .w_full()
            .h(px(3.))
            .rounded(px(1.5))
            .bg(rgba(self.stroke))
            .child(
                div()
                    .h_full()
                    .rounded(px(1.5))
                    .bg(rgba(self.accent))
                    .w(relative(fraction(value, minimum, maximum))),
            )
    }
}
