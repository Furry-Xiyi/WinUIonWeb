use super::xaml::Control;
use super::{Orientation, TextStyle, Theme, Xaml, stack_panel};
use gpui::{AnyElement, App, SharedString, Window, prelude::*};
use std::rc::Rc;
type Dispatch = dyn Fn(&str, &mut Window, &mut App);

impl Xaml {
    /// Give each mounted document a unique scope for stable GPUI button IDs.
    pub fn render(
        &self,
        scope: &str,
        theme: Theme,
        dispatch: impl Fn(&str, &mut Window, &mut App) + 'static,
    ) -> AnyElement {
        render_node(self.root(), scope, theme, Rc::new(dispatch))
    }
}

fn render_node(node: &Control, scope: &str, theme: Theme, dispatch: Rc<Dispatch>) -> AnyElement {
    match node {
        Control::Panel {
            horizontal,
            spacing,
            children,
        } => {
            let axis = if *horizontal {
                Orientation::Horizontal
            } else {
                Orientation::Vertical
            };
            stack_panel(axis, *spacing)
                .children(
                    children
                        .iter()
                        .map(|child| render_node(child, scope, theme, dispatch.clone())),
                )
                .into_any_element()
        }
        Control::Text(text) => theme
            .text_block(text.clone(), TextStyle::Body)
            .into_any_element(),
        Control::Button {
            offset,
            content,
            click,
        } => {
            let id = SharedString::from(format!("{scope}/{offset}"));
            let button = theme.button(id, content.clone());
            if let Some(name) = click.clone() {
                button.on_click(move |_, window, cx| dispatch(&name, window, cx))
            } else {
                button
            }
            .into_any_element()
        }
    }
}
