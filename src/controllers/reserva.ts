import { Request, Response } from "express";
import Reserva, { IReserva } from "../models/reserva";
import Mesa from "../models/mesa";

export default class ReservaController {
  async create(req: Request, res: Response) {
    try {
      const {
        nomeCliente,
        contatoCliente,
        mesaId,
        numeroMesa,
        quantidadePessoas,
        dataHoraReserva,
        duracaoReserva,
        observacoes,
        status,
      } = req.body;
      console.log(req.body);
      /* const validation = await this.validations(req.body);

      if (!validation.validate) {
        return res.status(500).json({ message: validation.message });
      } */
      const newReserva = new Reserva({
        nomeCliente,
        contatoCliente,
        mesaId,
        numeroMesa,
        quantidadePessoas,
        dataHoraReserva,
        duracaoReserva,
        observacoes,
        status,
      });
      await newReserva.save();
      res.status(201).json(newReserva);
    } catch (error) {
      res.status(500).json({ message: "Erro ao criar reserva", error });
    }
  }

  async list(req: Request, res: Response) {
    try {
      const { status, nomeCliente, numeroMesa, dataHoraReserva } = req.query;
      const filter: any = {};
      if (status) filter.status = status;
      if (nomeCliente)
        filter.nomeCliente = new RegExp(nomeCliente as string, "i");
      if (numeroMesa) filter.numeroMesa = Number(numeroMesa);
      if (dataHoraReserva)
        filter.dataHoraReserva = new Date(dataHoraReserva as string);
      const reservas = await Reserva.find(filter).populate("mesaId");
      res.json(reservas);
    } catch (error) {
      res.status(500).json({ message: "Erro ao buscar reservas", error });
    }
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    let {
      nomeCliente,
      contatoCliente,
      mesaId,
      numeroMesa,
      quantidadePessoas,
      dataHoraReserva,
      observacoes,
      status,
    } = req.body;
    try {
      const updatedReserva = await Reserva.findByIdAndUpdate(
        id,
        {
          nomeCliente,
          contatoCliente,
          mesaId,
          numeroMesa,
          quantidadePessoas,
          dataHoraReserva,
          observacoes,
          status,
        },
        { new: true }
      );

      const validateDataHoraReserva = new Date(dataHoraReserva);
      validateDataHoraReserva.setMinutes(
        validateDataHoraReserva.getMinutes() +
          (updatedReserva?.duracaoReserva || 90)
      );

      if (validateDataHoraReserva < new Date()) {
        status = "finalizado";
      } else if (
        new Date() >= new Date(dataHoraReserva) &&
        new Date() < validateDataHoraReserva
      ) {
        status = "ocupado";
      } else {
        status = "reservado";
      }

      if (!updatedReserva) {
        return res.status(404).json({ message: "Reserva não encontrada" });
      }
      res.json(updatedReserva);
    } catch (error) {
      res.status(500).json({ message: "Erro ao atualizar reserva", error });
    }
  }

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const deletedReserva = await Reserva.findByIdAndDelete(id);
      if (!deletedReserva) {
        return res.status(404).json({ message: "Reserva não encontrada" });
      }
      res.json({ message: "Reserva deletada com sucesso" });
    } catch (error) {
      res.status(500).json({ message: "Erro ao deletar reserva", error });
    }
  }

  private async validations(reserva: IReserva) {
    const duracaoReserva = Number(reserva.duracaoReserva) || 90;
    const mesaId = reserva.mesaId;

    if (!reserva.dataHoraReserva) {
      return { validate: false, message: 'Data/hora da reserva é obrigatória' };
    }

    const start = new Date(reserva.dataHoraReserva);
    if (isNaN(start.getTime())) {
      return { validate: false, message: 'Data/hora da reserva inválida' };
    }

    const now = new Date();
    const minAllowed = new Date(now.getTime() + 60 * 60 * 1000);
    if (start < minAllowed) {
      return {
        validate: false,
        message: 'A reserva deve ser feita com antecedência mínima de 1 hora',
      };
    }

    const end = new Date(start.getTime() + duracaoReserva * 60 * 1000);

    const existing = await Reserva.find({ mesaId });
    for (const r of existing) {
      const s = new Date(r.dataHoraReserva);
      const e = new Date(s.getTime() + (r.duracaoReserva || 90) * 60 * 1000);
      if (start < e && end > s) {
        return {
          validate: false,
          message: 'Já existe uma reserva para essa mesa em horário conflitante',
        };
      }
    }

    const capacidadeMesa = await Mesa.findById(mesaId, { capacidade: 1 });
    if (
      capacidadeMesa &&
      reserva.quantidadePessoas > capacidadeMesa.capacidade
    ) {
      return {
        validate: false,
        message: 'A quantidade de pessoas excede a capacidade da mesa',
      };
    }

    return { validate: true };
  }
}
