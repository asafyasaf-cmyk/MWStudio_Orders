// MW Studio – Firebase settings for the order site (index.html) and the admin screen (admin.html).
// Paste the firebaseConfig object from the Firebase console (Project settings → Your apps → Web app) instead of null, e.g.
// window.MW_FIREBASE = { apiKey: "…", authDomain: "….firebaseapp.com", projectId: "…", storageBucket: "….appspot.com", messagingSenderId: "…", appId: "…" };
// These values are public by design. Access is protected by firestore.rules, storage.rules and the authorised domains.
// While it is null the site works as before: no SMS code, no Google button, no personal area.
window.MW_FIREBASE = null;
