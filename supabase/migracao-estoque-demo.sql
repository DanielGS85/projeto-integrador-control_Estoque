-- Atualiza um banco Kemia existente para o catálogo de demonstração de dez produtos.
-- Pode ser executado novamente: a função também é usada pelo botão Suporte > Restaurar.

alter table item add column if not exists peso_kg numeric check (peso_kg is null or peso_kg > 0);

insert into endereco (codigo, local_id, rua, prateleira, nivel, tipo, capacidade, distancia_saida_m, led_canal)
select 'FAB-A-02-1', id, 'A', 2, 1, 'piso', 10, 24, null
from local where codigo = 'FAB'
and not exists (select 1 from endereco where codigo = 'FAB-A-02-1');

create or replace function public.restaurar_estoque_demo()
returns void
language plpgsql
set search_path = public, pg_temp
as $$
declare
  req_centro int;
  req_norte int;
begin
  delete from leitura_errada;
  delete from contagem;
  delete from nao_localizado;
  delete from devolucao_pendente;
  delete from movimento;
  delete from saldo;
  delete from tarefa_luz;
  delete from requisicao;
  delete from item;
  delete from anexo_a1;

  insert into item (codigo, descricao, unidade, peso_kg, tipo_armazenagem, valor_unitario, consumo_anual, requisicoes_ano)
  values
    ('MT-0301','Saco de cimento CP II - 50 kg','saco',50,'piso',45,1200,100),
    ('MT-0302','Saco de argamassa AC-II - 20 kg','saco',20,'piso',32,700,85),
    ('MT-0288','Tinta epóxi - lata 3,6L','lata',null,'prateleira',285,96,38),
    ('MT-0115','Conexão joelho 90° 100mm','peça',null,'prateleira',18.5,1320,88),
    ('MT-0177','Eletrodo revestido 2,5mm - kg','kg',1,'prateleira',32,310,71),
    ('MT-0263','Parafuso inox M10x40 - unidade','un',null,'prateleira',2.1,6400,93),
    ('MT-0250','Difusor de ar de membrana','un',null,'prateleira',42,980,26),
    ('MT-0101','Tubo PVC 100mm - barra 6m','barra',null,'rack_barras',95,480,62),
    ('MT-0161','Perfil metalon 40x40','barra',null,'rack_barras',58,840,47),
    ('MT-0190','Geomembrana PEAD 1,0mm - m²','m²',null,'externo_coberto',46,4800,29);

  insert into anexo_a1 (codigo, local_origem, saldo_erp, saldo_fisico)
  values
    ('MT-0101','C1',120,104), ('MT-0115','C1',340,298), ('MT-0161','PAT',210,188),
    ('MT-0177','C2',75,75), ('MT-0190','C2',1200,1045), ('MT-0250','C4',260,221),
    ('MT-0263','C4',1500,1318), ('MT-0288','C4',28,25),
    ('MT-0301','FAB',10,2), ('MT-0302','FAB',10,2);

  insert into saldo (item_id, endereco_id, quantidade, entrada_em)
  select i.id, e.id, v.quantidade, now() - make_interval(hours => v.horas)
  from (values
    ('MT-0301','FAB-A-01-1',2,48), ('MT-0302','FAB-A-02-1',2,44),
    ('MT-0288','C1-A-01-3',1,40), ('MT-0115','C1-A-02-3',2,36),
    ('MT-0177','C1-A-03-3',1,32), ('MT-0263','C1-A-01-2',10,28),
    ('MT-0250','C1-A-02-2',1,24), ('MT-0101','C2-A-01-1',1,20),
    ('MT-0161','C2-A-02-1',2,16), ('MT-0190','PAT-A-01-1',1,12)
  ) as v(codigo, endereco, quantidade, horas)
  join item i on i.codigo = v.codigo
  join endereco e on e.codigo = v.endereco;

  insert into requisicao (obra) values ('Obra Demonstração - Centro') returning id into req_centro;
  insert into requisicao_item (requisicao_id, item_id, quantidade)
  select req_centro, i.id, v.quantidade
  from (values ('MT-0301',1),('MT-0288',1)) as v(codigo, quantidade)
  join item i on i.codigo = v.codigo;

  insert into requisicao (obra) values ('Obra Demonstração - Norte') returning id into req_norte;
  insert into requisicao_item (requisicao_id, item_id, quantidade)
  select req_norte, i.id, v.quantidade
  from (values ('MT-0302',1),('MT-0115',1)) as v(codigo, quantidade)
  join item i on i.codigo = v.codigo;
end;
$$;

revoke all on function public.restaurar_estoque_demo() from public, anon, authenticated;
grant execute on function public.restaurar_estoque_demo() to service_role;

select public.restaurar_estoque_demo();
