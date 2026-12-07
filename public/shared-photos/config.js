// Edit this file to connect the site to your Google Drive.
// Leave apiKey or rootFolderId empty to run in demo mode with sample photos.
// Step-by-step instructions are in README.md.
window.PHOTO_CONFIG = {
  // Shown at the top of the site and in the browser tab.
  siteTitle: "Photos",
  tagline: "Tap any photo to view it full size and download it.",

  // Google Cloud API key with the Google Drive API enabled (read-only, public folders).
  apiKey: "AIzaSyCXVy1l6L49btvc7usfJTsu1f4KQnXf13Q",

  // The ID of your shared Drive folder (the part after /folders/ in its URL).
  // Each subfolder becomes an album. Photos directly inside it show as "More photos".
  rootFolderId: "1rOf9AB9p6P1YLnOw9A-xAHm4iVXsmRVw",

  // Sharing more than one folder: every public Drive folder gets its own link,
  //   <site>/?folder=<folder ID or full Drive link>
  // Make links on the page <site>/?new (paste a Drive folder link, copy the result).
  // Optional short names, used as <site>/?s=heffron :
  shares: {
    // heffron: "1rOf9AB9p6P1YLnOw9A-xAHm4iVXsmRVw",
  },

  // true: the site's plain address shows no photos or folder list; people need
  // a folder's own link (e.g. <site>/heffron). false: it shows the main folder.
  hideIndex: true,

  // Password-protected page that lists all active links (served by the website).
  // <site>/?new sends you there.
  adminUrl: "/photo-links",

  // Optional: OAuth web client ID. Lets you sign in on the site to upload photos,
  // create albums and remove photos. Leave empty to manage photos in Drive itself.
  clientId: "",
};
