### Step 1: Create the `index.html` File

1. Open your existing HTML file.
2. Copy the content of the HTML file.
3. Create a new file named `index.html` and paste the copied content into it.

### Step 2: Extract CSS

1. Look for `<style>` tags in your HTML file. If you find any, copy the CSS code inside these tags.
2. Create a new file named `styles.css` and paste the CSS code into it.
3. Remove the `<style>` tags from the `index.html` file.

### Step 3: Extract JavaScript

1. Look for `<script>` tags in your HTML file. If you find any, copy the JavaScript code inside these tags.
2. Create a new file named `script.js` and paste the JavaScript code into it.
3. Remove the `<script>` tags from the `index.html` file.

### Step 4: Link CSS and JavaScript in `index.html`

1. In the `<head>` section of your `index.html`, link the CSS file:
   ```html
   <link rel="stylesheet" href="styles.css">
   ```
2. Before the closing `</body>` tag, link the JavaScript file:
   ```html
   <script src="script.js"></script>
   ```

### Example Structure

Here’s an example of how your files might look:

#### `index.html`
```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Your Website Title</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <header>
        <h1>Welcome to My Website</h1>
    </header>
    <main>
        <p>This is a sample paragraph.</p>
    </main>
    <footer>
        <p>&copy; 2023 Your Name</p>
    </footer>
    <script src="script.js"></script>
</body>
</html>
```

#### `styles.css`
```css
body {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 0;
}

header {
    background-color: #4CAF50;
    color: white;
    padding: 15px;
    text-align: center;
}

footer {
    background-color: #4CAF50;
    color: white;
    text-align: center;
    padding: 10px;
    position: fixed;
    bottom: 0;
    width: 100%;
}
```

#### `script.js`
```javascript
document.addEventListener('DOMContentLoaded', function() {
    console.log('Document is ready!');
});
```

### Step 5: Upload to GitHub Pages

1. Create a new repository on GitHub.
2. Upload your `index.html`, `styles.css`, and `script.js` files to the repository.
3. Go to the repository settings and enable GitHub Pages from the main branch (or the branch you are using).
4. Your website should now be live at `https://<username>.github.io/<repository-name>/`.

### Conclusion

You have successfully converted your HTML file into an `index.html` file and separated the CSS and JavaScript into their respective files. Your GitHub Pages website is now ready to be published!