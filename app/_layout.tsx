import { Stack, router } from "expo-router";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase.config";
import { useEffect } from "react";
import { doc, getDoc } from "firebase/firestore";

export default function RootLayout() {

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/(auth)/login");
        return;
      }

      const snap = await getDoc(doc(db, "users", user.uid));
      const role = snap.data()?.role;

      router.replace(`/(app)/${role}/home`);
    });

    return unsub;
  }, []);

  return <Stack screenOptions={{ headerShown: false }} />;
}
