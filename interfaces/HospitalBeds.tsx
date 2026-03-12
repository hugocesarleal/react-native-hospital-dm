export interface HospitalBeds {
    id?: string;
    name: string;
    ward_id: string;
    occupied: boolean;
    patientId?: string;
}