import { Slot, router } from "expo-router";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../../firebase.config";
import { doc, getDoc } from "firebase/firestore";

export default function AuthLayout() {
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userDoc = await getDoc(doc(db, "users", user.uid))
        const userData = userDoc.data();
        router.replace(`/(app)/(drawer)/${userData?.role}/home`);
      } else {
        router.replace(`login`);
      }
    });
    return unsub;
  }, []);

  return <Slot />;
}
