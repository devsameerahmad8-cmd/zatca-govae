import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { routes } from './app.routes';

import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAy2jA0bP_KGYanDMrRK54fAJdkG5VhHQI",
  authDomain: "eservices-6c99a.firebaseapp.com",
  projectId: "eservices-6c99a",
  storageBucket: "eservices-6c99a.firebasestorage.app",
  messagingSenderId: "870797179526",
  appId: "1:870797179526:web:c20a0941bf5dde763faf07"
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(),

    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    provideFirestore(() => getFirestore())
  ]
};