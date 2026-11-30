\set ON_ERROR_STOP on

BEGIN;

DO $$
DECLARE
    v_usuario_id UUID := gen_random_uuid();
    v_leitor_id UUID := gen_random_uuid();
    v_obra_id UUID := gen_random_uuid();
    v_exemplar_id UUID := gen_random_uuid();
    v_emprestimo_id UUID := gen_random_uuid();

    v_restricao TEXT;

    v_data_emprestimo TIMESTAMP := '2026-11-29 10:00:00';
    v_data_prevista TIMESTAMP := '2026-12-13 10:00:00';
    v_data_devolucao TIMESTAMP := '2026-12-05 10:00:00';

BEGIN

    -- ==========================================
    -- PREPARACAO DOS DADOS
    -- ==========================================

    INSERT INTO "usuarios" (
        "id",
        "nome",
        "email",
        "senhaHash",
        "perfil",
        "atualizadoEm"
    ) VALUES (
        v_usuario_id,
        'Usuario de Teste',
        v_usuario_id::TEXT || '@example.com',
        'hash-de-teste',
        'LEITOR',
        NOW()
    );

    INSERT INTO "leitores" (
        "id",
        "usuarioId",
        "situacao",
        "atualizadoEm"
    ) VALUES (
        v_leitor_id,
        v_usuario_id,
        'ATIVO',
        NOW()
    );

    INSERT INTO "obras" (
        "id",
        "titulo",
        "autor",
        "atualizadoEm"
    ) VALUES (
        v_obra_id,
        'Obra de Teste',
        'Autor de Teste',
        NOW()
    );

    INSERT INTO "exemplares" (
        "id",
        "obraId",
        "status",
        "atualizadoEm"
    ) VALUES (
        v_exemplar_id,
        v_obra_id,
        'EMPRESTADO',
        NOW()
    );

    -- ==========================================
    -- TESTE 1: EMPRESTIMO VALIDO
    -- ==========================================

    INSERT INTO "emprestimos" (
        "id",
        "leitorId",
        "exemplarId",
        "dataEmprestimo",
        "dataPrevistaDevolucao",
        "status",
        "atualizadoEm"
    ) VALUES (
        v_emprestimo_id,
        v_leitor_id,
        v_exemplar_id,
        v_data_emprestimo,
        v_data_prevista,
        'ATIVO',
        NOW()
    );

    RAISE NOTICE 'PASSOU: emprestimo ativo valido';

    -- ==========================================
    -- TESTE 2: EMPRESTIMO ATIVO DUPLICADO
    -- ==========================================

    BEGIN

        INSERT INTO "emprestimos" (
            "id",
            "leitorId",
            "exemplarId",
            "dataEmprestimo",
            "dataPrevistaDevolucao",
            "status",
            "atualizadoEm"
        ) VALUES (
            gen_random_uuid(),
            v_leitor_id,
            v_exemplar_id,
            v_data_emprestimo,
            v_data_prevista,
            'ATIVO',
            NOW()
        );

        RAISE EXCEPTION
            'FALHOU: emprestimo ativo duplicado foi permitido';

    EXCEPTION
        WHEN unique_violation THEN

            GET STACKED DIAGNOSTICS
                v_restricao = CONSTRAINT_NAME;

            IF v_restricao IS DISTINCT FROM
                'emprestimos_exemplar_ativo_unique'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASSOU: emprestimo ativo duplicado bloqueado';

    END;

    -- ==========================================
    -- TESTE 3: STATUS INCONSISTENTE
    -- ==========================================

    BEGIN

        UPDATE "emprestimos"
        SET "status" = 'DEVOLVIDO'
        WHERE "id" = v_emprestimo_id;

        RAISE EXCEPTION
            'FALHOU: devolucao sem data foi permitida';

    EXCEPTION
        WHEN check_violation THEN

            GET STACKED DIAGNOSTICS
                v_restricao = CONSTRAINT_NAME;

            IF v_restricao IS DISTINCT FROM
                'emprestimos_status_devolucao_check'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASSOU: devolucao sem data bloqueada';

    END;

    -- ==========================================
    -- TESTE 4: PRAZO INVALIDO
    -- ==========================================

    BEGIN

        UPDATE "emprestimos"
        SET "dataPrevistaDevolucao" =
            v_data_emprestimo - INTERVAL '1 day'
        WHERE "id" = v_emprestimo_id;

        RAISE EXCEPTION
            'FALHOU: prazo anterior ao emprestimo foi permitido';

    EXCEPTION
        WHEN check_violation THEN

            GET STACKED DIAGNOSTICS
                v_restricao = CONSTRAINT_NAME;

            IF v_restricao IS DISTINCT FROM
                'emprestimos_prazo_devolucao_check'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASSOU: prazo anterior ao emprestimo bloqueado';

    END;

    -- ==========================================
    -- TESTE 5: DATA DE DEVOLUCAO INVALIDA
    -- ==========================================

    BEGIN

        UPDATE "emprestimos"
        SET
            "status" = 'DEVOLVIDO',
            "dataDevolucao" =
                v_data_emprestimo - INTERVAL '1 day'
        WHERE "id" = v_emprestimo_id;

        RAISE EXCEPTION
            'FALHOU: devolucao anterior ao emprestimo foi permitida';

    EXCEPTION
        WHEN check_violation THEN

            GET STACKED DIAGNOSTICS
                v_restricao = CONSTRAINT_NAME;

            IF v_restricao IS DISTINCT FROM
                'emprestimos_data_devolucao_check'
            THEN
                RAISE;
            END IF;

            RAISE NOTICE
                'PASSOU: devolucao anterior ao emprestimo bloqueada';

    END;

    -- ==========================================
    -- TESTE 6: DEVOLUCAO VALIDA
    -- ==========================================

    UPDATE "emprestimos"
    SET
        "status" = 'DEVOLVIDO',
        "dataDevolucao" = v_data_devolucao
    WHERE "id" = v_emprestimo_id;

    RAISE NOTICE 'PASSOU: devolucao valida';

    -- ==========================================
    -- TESTE 7: NOVO EMPRESTIMO APOS DEVOLUCAO
    -- ==========================================

    INSERT INTO "emprestimos" (
        "id",
        "leitorId",
        "exemplarId",
        "dataEmprestimo",
        "dataPrevistaDevolucao",
        "status",
        "atualizadoEm"
    ) VALUES (
        gen_random_uuid(),
        v_leitor_id,
        v_exemplar_id,
        v_data_devolucao,
        v_data_devolucao + INTERVAL '14 days',
        'ATIVO',
        NOW()
    );

    RAISE NOTICE
        'PASSOU: novo emprestimo apos devolucao';

    RAISE NOTICE
        'TODOS OS 7 TESTES DE INTEGRIDADE PASSARAM';

END;
$$;

ROLLBACK;