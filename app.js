// Import all the requirements
const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');
const multer = require('multer');
const cookieParser = require('cookie-parser');

// Variables
const password = '258456';
const port = '9999';
const uploadDir = './uploads';

// Handle uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    },
});

// Declare multer to upload constant
const upload = multer({ storage });

// Establish the server
http.createServer((req, res) => {
    // Parse the cookies in the request
    cookieParser()(req, res, () => {
        // Parse the URL and get the pathname
        const parsedUrl = url.parse(req.url);
        //const pathname = parsedUrl.pathname;
        const pathname = decodeURIComponent(parsedUrl.pathname);

        // Handle the upload form submission
        if (pathname === '/upload' && req.method === 'POST') {
            upload.single('file')(req, res, (err) => {
                if (err) {
                    console.error(err);
                    res.statusCode = 500;
                    res.end('Failed to save the file');
                    return;
                }

                // Set the password cookie in the response
                if (req.body.password === password) {
                    res.setHeader('Set-Cookie', `password=${req.body.password}`);
                } else {
                    // If the cookie is invalid, return the form
                    let html = '<!doctype html>';
                    html += '<html>';
                    html += '<head>';
                    html += '<title>Authentification</title>';
                    html += '<link rel="stylesheet" href="../style.css">';
                    html += '</head>';
                    html += '<body>';
                    html += '<form action="/upload" method="post" enctype="multipart/form-data">';
                    html += '<label for="password">Please re-enter password:</label>';
                    html += '<input type="password" id="password" name="password" placeholder="please enter password..." required />';
                    html += '<input type="submit" value="Submit" />';
                    html += '</form>';
                    html += '</body>';
                    html += '<footer>';
                    html += '</footer>';
                    html += '</html>';

                    return res.end(html);
                }

                // If the password is correct, serve the file browser
                serveFileBrowser(res);
            });
            return;
        }

        // Serve the uploaded files
        if (pathname.startsWith('/files/')) {
            serveFile(pathname, res);
            return;
        }

        // Serve the upload form
        if (pathname === '/') {
            serveForm(req, res);
            return;
        }

        // Serve the upload style
        if (pathname === '/style.css') {
            serveData(res, './style.css', 'text/css');
            return;
        }

        // Serve the upload background
        if (pathname === '/background.webp') {
            serveData(res, './background.webp', 'image/webp');
            return;
        }

        // Return a 404 for all other requests
        res.statusCode = 404;
        res.end('404 Not Found');
    });
}).listen(port);

// Serve the file browser page
function serveFileBrowser(res) {
    // Read the list of uploaded files
    fs.readdir(uploadDir, (err, files) => {
        if (err) {
            console.error(err);
            res.statusCode = 500;
            res.end('Error reading the directory');
            return;
        }

        // Build the HTML for the file browser
        let html = '<!doctype html>';
        html += '<html>';
        html += '<head>';
        html += '<title>Browser</title>';
        html += '<style>';
        html += 'html, body {';
        html += 'height: 100%;';
        html += 'overflow: hidden;';
        html += '}';
        html += 'body {';
        html += 'background: url(background.webp);';
        html += 'background-repeat: no-repeat;';
        html += 'background-size: cover;';
        html += '}';
        html += '.browser {';
        html += 'display: flex;';
        html += 'flex-direction: column;';
        html += 'align-items: center;';
        html += 'padding: 20px;';
        html += 'width: 500px;';
        html += 'margin: auto;';
        html += 'margin-top: 8px;';
        html += 'border: 1px solid #ccc;';
        html += 'border-radius: 5px;';
        html += 'background-color: #fff;';
        html += '}';
        html += 'h1, h2 {';
        html += 'margin-bottom: 5px;';
        html += 'font-size: large;';
        html += 'font-size: 16px;';
        html += 'font-weight: bold;';
        html += `font-family: 'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif;`;
        html += '}';
        html += 'a {';
        html += 'color: #00bfff;';
        html += 'opacity: 1;';
        html += 'font-size: 16px;';
        html += `font-family: 'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif;`;
        html += '}';
        html += 'input {';
        html += 'padding: 5px;';
        html += 'margin-bottom: 10px;';
        html += 'border: 1px solid #ccc;';
        html += 'border-radius: 5px;';
        html += 'font-size: 16px;';
        html += 'width: 100%;';
        html += '}';
        html += 'input[type="submit"] {';
        html += 'cursor: pointer;';
        html += 'background-color: #00bfff;';
        html += 'color: #fff;';
        html += 'border: 0;';
        html += 'border-radius: 5px;';
        html += 'font-size: 16px;';
        html += 'font-weight: bold;';
        html += `font-family: 'Gill Sans', 'Gill Sans MT', Calibri, 'Trebuchet MS', sans-serif;`;
        html += 'padding: 10px 20px;';
        html += 'width: 103%;';
        html += '}';
        html += '</style>';
        html += '</head>';
        html += '<body>';
        html += '<div class="browser">';
        html += '<h1>Uploaded Files</h1>';
        html += '<ul>';

        files.forEach((file) => {
            html += `<li><a href="/files/${file}">${file}</a></li>`;
        });

        html += '</ul>';
        html += '<h2>Upload a File</h2>';
        html += '<form action="/upload" method="post" enctype="multipart/form-data">';
        html += '<input type="file" name="file" required />';
        html += '<input type="submit" value="Upload" />';
        html += '</form>';
        html += '</div>';
        html += '</body>';
        html += '</html>';

        // Serve the HTML
        res.statusCode = 200;
        res.setHeader('Content-Type', 'text/html');
        res.end(html);
    });
}

// Serve files with their corresponding mime types
function serveFile(pathname, res) {
    // Get the file name and extension from the URL
    const fileName = pathname.split('/').pop();
    const fileExt = path.extname(fileName);

    // Set the Content-Type header based on the file's extension
    let contentType;
    switch (fileExt) {
        case '.png':
            contentType = 'image/png';
            break;
        case '.jpg':
        case '.jpeg':
            contentType = 'image/jpeg';
            break;
        case '.gif':
            contentType = 'image/gif';
            break;
        case '.svg':
            contentType = 'image/svg+xml';
            break;
        case '.txt':
            contentType = 'text/plain';
            break;
        case '.html':
            contentType = 'text/html';
            break;
        case '.css':
            contentType = 'text/css';
            break;
        case '.js':
            contentType = 'text/javascript';
            break;
        case '.mp4':
            contentType = 'video/mp4';
            break;
        case '.mp3':
            contentType = 'audio/mpeg';
            break;
        default:
            contentType = 'application/octet-stream';
            break;
    }

    // Serve the file
    const filePath = path.join(uploadDir, fileName);
    fs.readFile(filePath, (err, data) => {
        if (err) {
            console.error(err);
            res.statusCode = 404;
            res.end('File not found');
            return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        res.end(data);
    });
}

// Update the serveForm function to accept the req object as an argument
function serveForm(req, res) {
    // Check if the password cookie exists
    if (req.cookies.password && req.cookies.password === password) {
        // If the password cookie exists, include it in the form as a hidden input
        let html = '<!doctype html>';
        html += '<html>';
        html += '<head>';
        html += '<title>Authentification</title>';
        html += '<link rel="stylesheet" href="style.css">';
        html += '</head>';
        html += '<body>';
        html += '<form id="submitForm" action="/upload" method="post" enctype="multipart/form-data">';
        html += `<input type="hidden" id="password" name="password" value="${req.cookies.password}" />`;
        html += `<input type="submit" value="Click this button if you weren't redirected" />`;
        html += '</form>';
        html += '</body>';
        html += '<footer>';
        html += '<script type="text/javascript">';
        html += 'window.onload = function () {';
        html += 'document.getElementById("submitForm").submit();';
        html += '}';
        html += '</script>';
        html += '</footer>';
        html += '</html>';

        res.end(html);
    } else {
        // If the password cookie does not exist, render the form as usual
        let html = '<!doctype html>';
        html += '<html>';
        html += '<head>';
        html += '<title>Authentification</title>';
        html += '<link rel="stylesheet" href="style.css">';
        html += '</head>';
        html += '<body>';
        html += '<form action="/upload" method="post" enctype="multipart/form-data">';
        html += '<label for="password">Please enter password:</label>';
        html += '<input type="password" id="password" name="password" placeholder="please enter password..." required />';
        html += '<input type="submit" value="Submit" />';
        html += '</form>';
        html += '</body>';
        html += '</html>';

        res.end(html);
    }
}

// Serve the files for page
function serveData(res, filePath, contentType) {
    fs.readFile(filePath, (err, data) => {
        if (err) {
            console.error(err);
            res.statusCode = 500;
            res.end(`Error loading "${filePath}"`);
            return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', contentType);
        res.end(data);
    });
}
