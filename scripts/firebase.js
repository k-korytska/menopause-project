import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAvS40gET7u1RkDYY2wmeErAaI7LesMS0Q',
  authDomain: 'perimonsters.firebaseapp.com',
  projectId: 'perimonsters',
  storageBucket: 'perimonsters.firebasestorage.app',
  messagingSenderId: '870394475956',
  appId: '1:870394475956:web:af9d30d01efd45864deee1',
  measurementId: 'G-WGP6MKFP5L',
};

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const db = getFirestore(app);
