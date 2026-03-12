import { Unsubscribe } from "firebase/auth";
import { HospitalBeds } from "../interfaces/HospitalBeds";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase.config";

export default function listenBeds(hospital_id: string, callback: (beds: HospitalBeds[]) => void): Unsubscribe  {
    const bedsColRef = query(
        collection(db, "hospital", hospital_id, "beds"), 
        orderBy("name", "asc")
    );

    return onSnapshot(bedsColRef, (snapshot) => {
        const beds = snapshot.docs.map(doc => {
            const data = doc.data() as HospitalBeds;
            return { id: doc.id, ...data };
        })

        callback(beds);
    })
}