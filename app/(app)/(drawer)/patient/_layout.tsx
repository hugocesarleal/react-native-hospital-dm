import { onAuthStateChanged } from "firebase/auth";
import { useEffect } from "react";
import { auth, db } from "../../../../firebase.config";
import { router, Slot } from "expo-router";
import { doc, getDoc } from "firebase/firestore";

export default function PatientLayout() {
  useEffect(() => {
    onAuthStateChanged(auth, async (user) => {
      if (!user) return router.replace("/(auth)/login");

      const snap = await getDoc(doc(db, "users", user.uid));
      const role = snap.data()?.role;

      if (role !== "patient") router.replace(`/(app)/${role}/home`);
    });
  }, []);

  return <Slot />;
}
