import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

import { routes } from './app.routes';

import { provideFirebaseApp, initializeApp } from '@angular/fire/app';
import { provideFirestore, getFirestore } from '@angular/fire/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCQ-PfiCsxG9vSoJZwaDuT0l2xTlone98A",
  authDomain: "eservices-32268.firebaseapp.com",
  projectId: "eservices-32268",
  storageBucket: "eservices-32268.firebasestorage.app",
  messagingSenderId: "693521245747",
  appId: "1:693521245747:web:f9a66dc719e8d8beff6546"
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(),

    provideFirebaseApp(() => initializeApp(firebaseConfig)),
    provideFirestore(() => getFirestore())
  ]
};