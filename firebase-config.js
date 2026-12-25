// MW Studio – Firebase settings for the order site (index.html) and the admin screen (admin.html).
// Paste the firebaseConfig object from the Firebase console (Project settings → Your apps → Web app) instead of null, e.g.
// window.MW_FIREBASE = { apiKey: "…", authDomain: "….firebaseapp.com", projectId: "…", storageBucket: "….appspot.com", messagingSenderId: "…", appId: "…" };
// These values are public by design. Access is protected by firestore.rules, storage.rules and the authorised domains.
// While it is null the site works as before: no SMS code, no Google button, no personal area.
window.MW_FIREBASE = {
  apiKey: "AIzaSyCwyLknW342b4aC_gU084TUzMshj9-3MNI",
  authDomain: "mw-studio-orders.firebaseapp.com",
  projectId: "mw-studio-orders",
  storageBucket: "mw-studio-orders.firebasestorage.app",
  messagingSenderId: "415716775414",
  appId: "1:415716775414:web:ecb7ab4c21204f30f0a3d7"
};
// Both need the Blaze plan (on since 2026-12-26, free trial of 90 days). If billing ever stops, set them to false:
// customers then sign in with Google and guests order without a code.
// sms   – phone sign-in and the phone check before a guest order (Authentication → Phone)
// files – customer files, drawings and invoices in the personal area (Storage + storage.rules)
window.MW_FEATURES = { sms: true, files: true };
