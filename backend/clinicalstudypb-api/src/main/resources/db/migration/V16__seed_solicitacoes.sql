-- Task 4334 (T-110): solicitações fictícias de demonstração (somente desenvolvimento), no Estudo de Qualidade do
-- Sono em Adultos da V14. Migração separada, sem editar a V10 nem a V14.
--   * Paula: pede reagendamento do Seguimento de 30 dias (PENDENTE);
--   * Lucas: pede a retirada do estudo (PENDENTE);
--   * Beatriz: pediu reagendamento do Seguimento para fora da janela do protocolo (RECUSADA pelo coordenador).
-- As datas são relativas a CURRENT_DATE, como na V14: o Seguimento (D30 ± 3) fica entre ontem e daqui a 5 dias.

-- ---- Pedidos de reagendamento (RF19): apontam o Seguimento de 30 dias AGENDADO de cada participante
INSERT INTO solicitacao (candidato_id, tipo, status, visita_id, data_sugerida, motivo,
                         decidida_por_id, decidida_em, justificativa, criado_em)
SELECT c.id, 'REAGENDAMENTO', s.status, vi.id, CURRENT_DATE + s.dias_sugeridos, s.motivo,
       CASE WHEN s.status <> 'PENDENTE' THEN coord.id END,
       CASE WHEN s.status <> 'PENDENTE' THEN (CURRENT_DATE - 1) + TIME '11:00' END,
       s.justificativa,
       (CURRENT_DATE - s.dias_atras) + TIME '19:20'
FROM (VALUES
    ('participante@clinicalstudypb.test',  'PENDENTE', 4, 'Vou estar viajando a trabalho na data marcada', NULL, 1),
    ('participante3@clinicalstudypb.test', 'RECUSADA', 9, 'Prefiro ir na semana seguinte',
     'A data pedida fica fora da janela do protocolo (Seguimento de 30 dias, com tolerância de 3 dias)', 2)
) AS s(email, status, dias_sugeridos, motivo, justificativa, dias_atras)
JOIN candidato c ON LOWER(c.email) = s.email
JOIN visita_prevista vp ON vp.estudo_id = c.estudo_id AND vp.ordem = 2
JOIN visita vi ON vi.candidato_id = c.id AND vi.visita_prevista_id = vp.id AND vi.status = 'AGENDADA'
CROSS JOIN (SELECT id FROM usuario WHERE LOWER(email) = 'coordenador@clinicalstudypb.test') AS coord
WHERE c.estudo_id = (SELECT id FROM estudo WHERE titulo = 'Estudo de Qualidade do Sono em Adultos');

-- ---- Pedido de retirada (RF20): Lucas, ainda INCLUIDO, aguardando o coordenador
INSERT INTO solicitacao (candidato_id, tipo, status, motivo, criado_em)
SELECT c.id, 'RETIRADA', 'PENDENTE', 'Não consigo conciliar as visitas com o novo horário de trabalho',
       CURRENT_DATE + TIME '08:15'
FROM candidato c
WHERE LOWER(c.email) = 'participante2@clinicalstudypb.test'
  AND c.estudo_id = (SELECT id FROM estudo WHERE titulo = 'Estudo de Qualidade do Sono em Adultos');
