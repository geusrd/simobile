// strukture response result API
export interface ApiResult {
    result: string; // success or no
    message?: string; // optional : added message or error
    id?: string; // optional : id data yang berhasil dibuat
    data?: any[]; // optional : array of datas from sql
    url?: string; // optional : url gambar hasil upload
}