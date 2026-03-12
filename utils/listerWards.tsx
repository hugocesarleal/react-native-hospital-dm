import { Unsubscribe } from "firebase/auth";
import { HospitalWards } from "../interfaces/HospitalWards";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase.config";

export default function listenWards(hospital_id: string, callback: (wards: HospitalWards[]) => void): Unsubscribe {
    const wardsColRef = query(
        collection(db, "hospital", hospital_id, "wards"),
        orderBy("name", "asc")
    );

    return onSnapshot(wardsColRef, (snapshot) => {
        const wards = snapshot.docs.map(doc => {
            const data = doc.data() as HospitalWards;
            return { id: doc.id, ...data };
        })

        callback(wards);
    })
}