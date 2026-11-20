export interface UserDocument {
    id: number;
    name: string;
    contentType: string;
    sizeBytes: number;
    createdAt: string | null;
    expiresAt?: string | null;
}
