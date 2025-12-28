import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC1D4S9CpGaOb7Tp0eMs19sdbHJAcwFoXw",
  authDomain: "papertrade-1.firebaseapp.com",
  projectId: "papertrade-1",
  storageBucket: "papertrade-1.firebasestorage.app",
  messagingSenderId: "525790863520",
  appId: "1:525790863520:web:345dd4ad019b84dcc469c5"
};

export const isConfigured = true;

let app;
let db = null;

try {
  // Initialisiere die App
  app = initializeApp(firebaseConfig);
  
  // Initialisiere Firestore mit expliziter App-Instanz
  if (app) {
    db = getFirestore(app);
    console.log("Firebase erfolgreich initialisiert:", app.name);
  }
} catch (error) {
  console.error("KRITISCHER Firebase Fehler:", error);
  // Wir werfen den Fehler nicht weiter, damit die App im "Offline/Local"-Modus weiterlaufen kann
}

export { db };