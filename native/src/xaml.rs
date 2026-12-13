//! Small, strict subset of WinUI markup. No scripts or data binding.
use roxmltree::{Document, Node};

#[derive(Debug, PartialEq)]
pub(crate) enum Control {
    Panel {
        horizontal: bool,
        spacing: f32,
        children: Vec<Control>,
    },
    Text(String),
    Button {
        offset: usize,
        content: String,
        click: Option<String>,
    },
}

#[derive(Debug)]
pub struct Xaml(Control);

impl Xaml {
    pub fn parse(source: &str) -> Result<Self, String> {
        let doc = Document::parse(source).map_err(|e| e.to_string())?;
        parse_node(doc.root_element(), 0).map(Self)
    }
    pub(crate) fn root(&self) -> &Control {
        &self.0
    }
}

fn parse_node(node: Node<'_, '_>, depth: usize) -> Result<Control, String> {
    if depth >= 64 {
        return Err("XAML nesting exceeds 64 levels".into());
    }
    let tag = node.tag_name().name();
    let attrs: &[&str] = match tag {
        "StackPanel" => &["Orientation", "Spacing"],
        "TextBlock" => &["Text"],
        "Button" => &["Content", "Click"],
        _ => return Err(format!("Unsupported element <{tag}>")),
    };
    for attr in node.attributes() {
        if attr.namespace().is_some() || !attrs.contains(&attr.name()) {
            return Err(format!("Unsupported attribute {tag}.{}", attr.name()));
        }
        if attr.value().trim_start().starts_with('{') {
            return Err(format!(
                "Markup extensions are unsupported in {tag}.{}",
                attr.name()
            ));
        }
    }
    let text: String = node
        .children()
        .filter(Node::is_text)
        .filter_map(|n| n.text())
        .collect();
    let text = text.trim();
    let elements = node.children().filter(Node::is_element);
    if tag == "StackPanel" {
        if !text.is_empty() {
            return Err("StackPanel requires child elements".into());
        }
        let horizontal = match node.attribute("Orientation").unwrap_or("Vertical") {
            "Vertical" => false,
            "Horizontal" => true,
            _ => return Err("Invalid Orientation".into()),
        };
        let spacing = node
            .attribute("Spacing")
            .unwrap_or("0")
            .parse::<f32>()
            .ok()
            .filter(|s| s.is_finite() && *s >= 0.)
            .ok_or("Invalid Spacing")?;
        let children = elements
            .map(|n| parse_node(n, depth + 1))
            .collect::<Result<_, _>>()?;
        return Ok(Control::Panel {
            horizontal,
            spacing,
            children,
        });
    }
    if elements.count() != 0 {
        return Err(format!("Nested content unsupported in {tag}"));
    }
    let attr = node.attribute(if tag == "Button" { "Content" } else { "Text" });
    if attr.is_some() && !text.is_empty() {
        return Err(format!("Duplicate content in {tag}"));
    }
    let content = attr.unwrap_or(text).to_owned();
    if tag == "TextBlock" {
        Ok(Control::Text(content))
    } else {
        Ok(Control::Button {
            offset: node.range().start,
            content,
            click: node.attribute("Click").map(str::to_owned),
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn readme_layout() {
        let xaml = Xaml::parse(r#"<StackPanel Spacing="12"><TextBlock Text="Hello, WinUI on Web" /><Button>确定</Button></StackPanel>"#).unwrap();
        let Control::Panel {
            horizontal,
            spacing,
            children,
        } = xaml.root()
        else {
            panic!()
        };
        assert!(!horizontal);
        assert_eq!(*spacing, 12.);
        assert_eq!(children[0], Control::Text("Hello, WinUI on Web".into()));
        assert!(matches!(&children[1],Control::Button{content,click:None,..} if content=="确定"));
    }
    #[test]
    fn gallery_preserves_click_and_orientation() {
        let sample = Xaml::parse(include_str!("../examples/sample.xaml")).unwrap();
        let Control::Panel {
            horizontal,
            children,
            ..
        } = sample.root()
        else {
            panic!()
        };
        assert!(horizontal);
        assert!(
            matches!(&children[1], Control::Button {click: Some(name), ..} if name == "Complete")
        );
    }

    #[test]
    fn rejects_unsupported_and_invalid_markup() {
        for bad in [
            r#"<Grid/>"#,
            r#"<Button Foo="1"/>"#,
            r#"<StackPanel Spacing="NaN"/>"#,
            r#"<TextBlock Text="{Binding Name}"/>"#,
            r#"<Button Content="X">Y</Button>"#,
        ] {
            assert!(Xaml::parse(bad).is_err(), "{bad}");
        }
    }
}
