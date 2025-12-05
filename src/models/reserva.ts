import mongoose, { Schema, Document } from 'mongoose';

export interface IReserva extends Document {
    nomeCliente: string;
    contatoCliente: string;
    mesaId: mongoose.Types.ObjectId;
    numeroMesa: number;
    quantidadePessoas: number;
    dataHoraReserva: Date;
    duracaoReserva: number;
    observacoes?: string;
    status: 'reservado' | 'ocupado' | 'finalizado' | 'cancelado';
}

const ReservaSchema: Schema = new Schema({
    nomeCliente: { type: String, required: true },
    contatoCliente: { type: String, required: true },
    numeroMesa: { type: Number, required: true },
    mesaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Mesa', required: true },
    quantidadePessoas: { type: Number, required: true },
    duracaoReserva: { type: Number, required: true, default: 90 },
    dataHoraReserva: { type: Date, required: true },
    observacoes: { type: String, required: false },
    status: { type: String, required: true, enum: ['reservado', 'ocupado', 'finalizado', 'cancelado'], default: 'reservado' },
});

export default mongoose.model<IReserva>('Reserva', ReservaSchema);



