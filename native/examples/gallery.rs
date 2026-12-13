use fluent_gpui::{ButtonStyle, Orientation, TextStyle, Theme, Xaml, stack_panel, wrap_panel};
use gpui::{
    App, Application, Bounds, Context, Window, WindowBounds, WindowOptions, prelude::*, px, size,
};

struct Gallery {
    markup: Xaml,
    dark: bool,
    progress: u8,
}

impl Render for Gallery {
    fn render(&mut self, _: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let t = if self.dark { Theme::DARK } else { Theme::LIGHT };
        let controls = wrap_panel(8.)
            .child(
                t.button("advance", "增加 10%")
                    .style(ButtonStyle::Accent)
                    .enabled(self.progress < 100)
                    .on_click(cx.listener(|view, _, _, cx| {
                        view.progress = (view.progress + 10).min(100);
                        cx.notify();
                    })),
            )
            .child(
                t.button("reset", "重置")
                    .enabled(self.progress > 0)
                    .on_click(cx.listener(|view, _, _, cx| {
                        view.progress = 0;
                        cx.notify();
                    })),
            );
        let card = t.border().p(px(20.)).child(
            stack_panel(Orientation::Vertical, 16.)
                .child(t.text_block(format!("完成进度  {}%", self.progress), TextStyle::Subtitle))
                .child(t.progress_bar(self.progress.into(), 0., 100.))
                .child(controls),
        );
        t.page().id("gallery").overflow_y_scroll().p(px(28.)).child(
            stack_panel(Orientation::Vertical, 20.)
                .child(t.text_block("Fluent GPUI", TextStyle::Title))
                .child(
                    t.toggle_switch("theme", "深色模式", self.dark)
                        .on_click(cx.listener(|view, _, _, cx| {
                            view.dark = !view.dark;
                            cx.notify();
                        })),
                )
                .child(card)
                .child(self.markup.render(
                    "sample",
                    t,
                    cx.listener(|view, name: &str, _, cx| {
                        if name == "Complete" {
                            view.progress = 100;
                            cx.notify();
                        }
                    }),
                )),
        )
    }
}

fn main() {
    Application::new().run(|cx: &mut App| {
        cx.on_window_closed(|cx| {
            if cx.windows().is_empty() {
                cx.quit();
            }
        })
        .detach();
        let bounds = Bounds::centered(None, size(px(480.), px(440.)), cx);
        cx.open_window(
            WindowOptions {
                window_bounds: Some(WindowBounds::Windowed(bounds)),
                ..Default::default()
            },
            |_, cx| {
                cx.new(|_| Gallery {
                    dark: false,
                    progress: 0,
                    markup: Xaml::parse(include_str!("sample.xaml")).expect("示例 XAML 无效"),
                })
            },
        )
        .expect("无法打开示例窗口");
        cx.activate(true);
    });
}
