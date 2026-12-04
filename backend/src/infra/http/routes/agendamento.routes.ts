import { Router } from 'express';
import {
  criarAgendamentoController,
  listarAgendamentosController,
  buscarAgendamentoPorIdController,
  listarHorariosOcupadosController,
  cancelarAgendamentoController,
  confirmarAgendamentoController,
  buscarCheckoutAgendamentoController,
} from '../controllers/AgendamentoController';
import { autenticar } from '../middlewares/autenticar';
import { somenteAdmin } from '../middlewares/somenteAdmin';

const router = Router();

router.post('/agendamentos', autenticar, criarAgendamentoController);
router.get('/agendamentos', autenticar, listarAgendamentosController);
router.get('/agendamentos/horarios-ocupados', autenticar, listarHorariosOcupadosController);
router.get('/agendamentos/:id', autenticar, buscarAgendamentoPorIdController);
router.patch('/agendamentos/:id/cancelar', autenticar, cancelarAgendamentoController);
router.patch('/agendamentos/:id/confirmar', autenticar, somenteAdmin, confirmarAgendamentoController);
router.get('/agendamentos/:id/checkout', autenticar, buscarCheckoutAgendamentoController);

export const agendamentoRoutes = router;