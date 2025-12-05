import { Request, Response } from "express";
import Mesa from "../models/mesa";

export default class MesaController {
  async create(req: Request, res: Response) {
    console.log(req.body);
    const { numero, capacidade, localizacao } = req.body;
    try {
      const newMesa = new Mesa({ numero, capacidade, localizacao });
      await newMesa.save();
      res.status(201).json(newMesa);
    } catch (error) {
      res.status(500).json({ message: "Erro ao criar mesa", error });
    }
  }

  async list(req: Request, res: Response) {
    try {
      const mesas = await Mesa.find();
      res.json(mesas);
    } catch (error) {
      res.status(500).json({ message: "Erro ao buscar mesas", error });
    }
  }

  async update(req: Request, res: Response) {
    const { id } = req.params;
    const { numero, capacidade, localizacao } = req.body;
    try {
      const updatedMesa = await Mesa.findByIdAndUpdate(
        id,
        { numero, capacidade, localizacao },
        { new: true }
      );
      if (!updatedMesa) {
        return res.status(404).json({ message: "Mesa não encontrada" });
      }
      res.json(updatedMesa);
    } catch (error) {
      res.status(500).json({ message: "Erro ao atualizar mesa", error });
    }
  }

  async delete(req: Request, res: Response) {
    const { id } = req.params;
    try {
      const deletedMesa = await Mesa.findByIdAndDelete(id);
      if (!deletedMesa) {
        return res.status(404).json({ message: "Mesa não encontrada" });
      }
      res.json({ message: "Mesa deletada com sucesso" });
    } catch (error) {
      res.status(500).json({ message: "Erro ao deletar mesa", error });
    }
  }
}
