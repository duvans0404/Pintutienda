import { Transaction } from 'sequelize';
import { sequelize } from '../config/database';
import { BasePaint, CustomMix, Pigment, type FormulaIngredient, type MixState } from '../models';
import { AppError } from '../middlewares/errorHandler';

interface CreateMixInput { nombreColor: string; hexResultante: string; basePaintId: number; estado: MixState; formulaNoSQL: Array<{ pigmentId: number; mililitros: number }> }

export const createMix = async (userId: number, input: CreateMixInput): Promise<CustomMix> => sequelize.transaction(async (transaction: Transaction) => {
  const base = await BasePaint.findByPk(input.basePaintId, { transaction });
  if (!base) throw new AppError(404, 'Base de pintura no encontrada.');
  if (input.estado === 'PREPARADA' && base.stock < 1) throw new AppError(409, 'No hay stock suficiente de la base.');

  const combined = new Map<number, number>();
  for (const item of input.formulaNoSQL) combined.set(item.pigmentId, (combined.get(item.pigmentId) ?? 0) + item.mililitros);
  const formula: FormulaIngredient[] = [];
  let total = base.precioBase;
  for (const [pigmentId, mililitros] of combined) {
    const pigment = await Pigment.findByPk(pigmentId, { transaction });
    if (!pigment) throw new AppError(404, `Pigmento ${pigmentId} no encontrado.`);
    if (input.estado === 'PREPARADA' && pigment.stockMililitros < mililitros) throw new AppError(409, `Stock insuficiente para ${pigment.nombre}.`);
    formula.push({ pigmentId, nombre: pigment.nombre, mililitros });
    total += mililitros * pigment.precioPorMililitro;
    if (input.estado === 'PREPARADA') { pigment.stockMililitros -= mililitros; await pigment.save({ transaction }); }
  }
  if (input.estado === 'PREPARADA') { base.stock -= 1; await base.save({ transaction }); }
  return CustomMix.create({ ...input, formulaNoSQL: formula, userId, precioTotalCalculado: Math.round(total * 100) / 100 }, { transaction });
});
