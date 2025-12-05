import mongoose, { Schema, Document } from 'mongoose';


export interface IMesa extends Document {
    numero: number;
    capacidade: number;
    localizacao: 'salão' | 'varanda' | 'área interna';
}

const MesaSchema: Schema = new Schema({
    numero: { type: Number, required: true, unique: true },
    capacidade: { type: Number, required: true },
    localizacao: { type: String, required: true, enum: ['salão', 'varanda', 'área interna'] }
});

export default mongoose.model<IMesa>('Mesa', MesaSchema);

