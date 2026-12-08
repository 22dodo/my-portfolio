// Edit this file to connect the site to your Google Drive.
// Leave apiKey or rootFolderId empty to run in demo mode with sample photos.
// Step-by-step instructions are in README.md.
window.PHOTO_CONFIG = {
  // Shown at the top of the site and in the browser tab.
  siteTitle: "Photos",
  tagline: "Tap any photo to view it full size and download it.",

  // Google Cloud API key with the Google Drive API enabled (read-only, public folders).
  apiKey: "AIzaSyCXVy1l6L49btvc7usfJTsu1f4KQnXf13Q",

  // The folder shown when there's no links page. With adminUrl set, it is only
  // used once: it becomes the first entry in the list of links.
  rootFolderId: "1rOf9AB9p6P1YLnOw9A-xAHm4iVXsmRVw",

  // Without a links page: true hides the plain address (people need a link).
  hideIndex: true,

  // Password-protected page where you add and delete links (served by the website).
  // Only links in its list work: <site>/shared-photos/<name>. <site>/?new goes there.
  adminUrl: "/photo-links",

  // Cached image endpoint on the website (faster than loading from Google each time).
  imageProxy: "/photo-links/image",

  // Optional: OAuth web client ID. Lets you sign in on the site to upload photos,
  // create albums and remove photos. Leave empty to manage photos in Drive itself.
  clientId: "",
};
