import { Slot, useRouter, useSegments } from "expo-router";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../../../../firebase.config";
import { doc, getDoc } from "firebase/firestore";

export default function AdminLayout() {
  const router = useRouter();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/(auth)/login");
        return;
      }

      const snap = await getDoc(doc(db, "users", user.uid));
      const role = snap.data()?.role;

      if (role !== "admin") {
        router.replace(`/(app)/${role}/home`);
        return;
      }
    });

    return unsub;
  }, []);

  return <Slot />;
}
