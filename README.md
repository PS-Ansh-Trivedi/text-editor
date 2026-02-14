# My Text Editor

A feature-rich, modern text editor built with React and TipTap, offering advanced document editing capabilities similar to Microsoft Word. This editor provides a comprehensive set of formatting tools, image manipulation, table support, and custom text boxes.

## 🌟 Features

### Rich Text Editing
- **Text Formatting**: Bold, italic, underline, and strikethrough
- **Paragraph Styles**: Normal text, Heading 1-3, and blockquotes
- **Font Sizing**: Adjustable font sizes with increment/decrement controls
- **Font Families**: Multiple font family options
- **Text Alignment**: Left, center, right, and justify alignment
- **Lists**: Bulleted and numbered lists with proper nesting

### Advanced Features
- **Tables**: Insert, edit, and manipulate tables with full control
  - Add/remove rows and columns
  - Merge and split cells
  - Delete entire tables
- **Images**: Comprehensive image handling
  - Upload and insert images
  - Resize with aspect ratio lock/unlock
  - Rotate images
  - Multiple wrap modes (inline, square, tight, top/bottom, behind, in front)
  - Adjustable margins and positioning
- **Text Boxes**: Create floating text boxes with independent formatting
  - Drag and drop positioning
  - Resizable containers
  - Full rich text editing within boxes
- **Links**: Insert and edit hyperlinks with custom text
- **Article Links**: Auto-convert special format `#=OpenArticle=#/[number]` to clickable links

### User Experience
- **Intuitive Toolbar**: Comprehensive toolbar with all formatting options
- **Keyboard Shortcuts**: Standard shortcuts for common operations
- **Real-time Updates**: Live preview of all formatting changes
- **Responsive Design**: Works seamlessly across different screen sizes

## 🚀 Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd my-text-editor
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

The application will open in your browser at [http://localhost:3000](http://localhost:3000).

## 📦 Available Scripts

### `npm start`
Runs the app in development mode.  
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.  
You may also see any lint errors in the console.

### `npm test`
Launches the test runner in interactive watch mode.  
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`
Builds the app for production to the `build` folder.  
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.  
Your app is ready to be deployed!

### `npm run eject`
**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time.

## 🛠️ Tech Stack

### Core Technologies
- **React** (v19.2.3) - UI framework
- **TipTap** (v3.14.0+) - Headless rich text editor framework
- **Lucide React** - Icon library

### TipTap Extensions
- `@tiptap/starter-kit` - Basic editing functionality
- `@tiptap/extension-table` - Table support
- `@tiptap/extension-link` - Hyperlink support
- `@tiptap/extension-image` - Image handling
- `@tiptap/extension-text-align` - Text alignment
- `@tiptap/extension-underline` - Underline formatting
- `@tiptap/extension-text-style` - Text styling
- `@tiptap/extension-font-family` - Font family support
- Custom extensions for font size, images, and article links

### Styling
- **Tailwind CSS** (v3.4.17) - Utility-first CSS framework
- **PostCSS** - CSS processing
- Custom CSS for editor-specific styling

### Development Tools
- **React Scripts** (v5.0.1) - Build tooling
- **Testing Library** - Component testing
- **Web Vitals** - Performance monitoring

## 📁 Project Structure

```
my-text-editor/
├── public/
│   ├── index.html
│   ├── favicon.ico
│   └── manifest.json
├── src/
│   ├── components/
│   │   ├── EditorToolbar.js          # Main toolbar component
│   │   ├── ImageLayoutToolbar.js     # Image manipulation controls
│   │   ├── ImageSettingsDialog.js    # Image settings modal
│   │   ├── LinkDialog.js             # Link insertion/editing dialog
│   │   ├── ParagraphStyleDropdown.js # Paragraph style selector
│   │   ├── TableControls.js          # Table manipulation controls
│   │   ├── TableDialog.js            # Table insertion dialog
│   │   ├── TextBox.js                # Floating text box component
│   │   └── TextBoxControls.js        # Text box controls
│   ├── extensions/
│   │   ├── ArticleLinkExtension.js   # Custom article link handler
│   │   ├── CustomImage.js            # Enhanced image node
│   │   ├── CustomImageExtension.js   # Custom image extension
│   │   └── FontSizeExtension.js      # Font size extension
│   ├── styles/
│   │   └── [CSS files]
│   ├── utils/
│   │   └── [Utility functions]
│   ├── App.js                        # Main app component
│   ├── TextEditor.js                 # Core editor component
│   ├── index.js                      # Entry point
│   └── index.css                     # Global styles
├── package.json
├── tailwind.config.js
└── README.md
```

## 🎨 Key Components

### TextEditor
The main editor component that orchestrates all functionality:
- Manages editor state and content
- Handles image and text box positioning
- Coordinates toolbar interactions
- Manages undo/redo operations

### EditorToolbar
Comprehensive toolbar providing:
- Text formatting controls
- Paragraph style selection
- Font size adjustment
- Alignment options
- List controls
- Table and image insertion
- Link management

### ImageLayoutToolbar
Advanced image manipulation:
- Resize handles (8-direction)
- Rotation controls
- Wrap mode selection
- Margin adjustments
- Aspect ratio lock/unlock

### TextBox
Floating text containers with:
- Independent TipTap editor instances
- Drag-and-drop positioning
- Resizable boundaries
- Full formatting capabilities

## 🔧 Configuration

### Tailwind Configuration
The project uses Tailwind CSS with custom configuration in `tailwind.config.js`.

### PostCSS
PostCSS is configured for Tailwind CSS processing via `postcss.config.js`.

## 🧪 Testing

The project includes testing setup with:
- Jest (via React Scripts)
- React Testing Library
- Testing utilities in `setupTests.js`

Run tests with:
```bash
npm test
```

## 📱 Browser Support

The application supports modern browsers:
- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🚢 Deployment

Build the production bundle:
```bash
npm run build
```

The optimized files will be in the `build/` folder, ready for deployment to any static hosting service.

For more deployment options, see the [Create React App deployment documentation](https://facebook.github.io/create-react-app/docs/deployment).

## 📝 Usage Examples

### Basic Text Editing
1. Start typing in the editor
2. Select text to apply formatting
3. Use toolbar buttons or keyboard shortcuts

### Inserting Images
1. Click the image icon in the toolbar
2. Select an image file
3. Drag to position, resize using handles
4. Use the image toolbar to adjust wrap mode and margins

### Creating Tables
1. Click the table icon
2. Specify rows and columns
3. Use table controls to add/remove rows and columns
4. Right-click for additional options

### Adding Text Boxes
1. Click the text box icon
2. Click and drag to create a box
3. Double-click to edit content
4. Drag to reposition, resize as needed

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is private and proprietary.

## 🙏 Acknowledgments

- Built with [Create React App](https://create-react-app.dev/)
- Powered by [TipTap](https://tiptap.dev/)
- Icons from [Lucide](https://lucide.dev/)
- Styled with [Tailwind CSS](https://tailwindcss.com/)

## 📞 Support

For issues, questions, or suggestions, please open an issue in the repository.

---

**Note**: This is a feature-rich text editor designed for document creation and editing. For best results, use a modern browser with JavaScript enabled.
