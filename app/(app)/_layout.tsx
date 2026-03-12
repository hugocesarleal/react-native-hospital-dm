import { Slot, router } from "expo-router";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../../firebase.config";
import { doc, getDoc } from "firebase/firestore";
import { ActivityIndicator, View, Text } from "react-native";

export default function AppLayout() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        router.replace("/(auth)/login");
        return;
      }

      const snap = await getDoc(doc(db, "users", user.uid));
      const role = snap.data()?.role;

      if (!role) {
        router.replace("/(auth)/login");
        return;
      }

      setLoading(false);
    });

    return unsub;
  }, []);

  if (loading) return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <ActivityIndicator size="large" />
      <Text>Loading...</Text>
    </View>
  );

  return <Slot />;
}
