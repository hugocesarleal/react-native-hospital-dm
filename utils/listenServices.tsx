import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "../firebase.config";
import { HospitalServices } from "../interfaces/HospitalService";
import { Unsubscribe } from "firebase/auth";

export default function listenServices(hospital_id: string, callback: (services: HospitalServices[]) => void) : Unsubscribe {
    const servicesColRef = query(
        collection(db, "hospital", hospital_id, "services"),
        orderBy("name", "asc")
    );

    return onSnapshot(servicesColRef, (snapshot) => {
        const services: HospitalServices[] = snapshot.docs.map(doc => {
            const data = doc.data() as HospitalServices;
            return { id: doc.id, ...data };
        })
        callback(services)
    })
}