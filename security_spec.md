# Security Specification — Projeto Renascer (Firestore)

## Data Invariants
1. **Privacidade dos alunos**: Nenhum usuário anônimo ou autenticado não-administrador pode ler (`get`), listar (`list`), editar (`update`) ou excluir (`delete`) documentos em `/students/{studentId}`.
2. **Cadastro público controlado**: Pais e responsáveis podem criar documentos em `/students/{studentId}`, desde que cumpram estritamente o esquema `Student` (sem campos extras, foto JPEG Base64 <= 340 KB / string <= 480000 chars, timestamps iguais a `request.time`).
3. **Verificação de e-mail obrigatória**: Todas as regras que checam identidade de administrador exigem `request.auth.token.email_verified == true`.
4. **Prova write-only de chave de acesso**: `/admin_key_proofs/{proofId}` não permite `get`, `list`, `update` ou `delete`. Apenas `create` autenticado com hash SHA-256 válido e criação atômica correspondente em `/admin_emails/{email}` (`existsAfter`).
5. **Bloqueio de auto-promoção sem chave**: Mesmo administradores já autorizados precisam enviar um `WriteBatch` atômico gravando a prova válida em `/admin_key_proofs/{proofId}` junto com `/admin_emails/{email}` (`getAfter`).
6. **Imutabilidade de administradores permanentes**: Os e-mails permanentes (`danielecristinasilvasantos@gmail.com`, `christina.souza.2011@gmail.com`, `ja.nascimento@live.com`) não dependem de `admin_emails` e não podem ser removidos via Firestore.

## Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Leitura pública de `/students/abc123` sem autenticação.
2. Listagem de `/students` por usuário Google autenticado que não é ADM.
3. Criação de `/students/abc123` com campo extra (shadow field) `isAdmin: true`.
4. Criação de `/students/abc123` com `photoDataUrl` acima de 480.000 caracteres.
5. Criação de `/students/abc123` com `createdAt` forjado diferente de `request.time`.
6. Criação de `/students/id_invalido_muito_longo...` (>128 chars) ou caracteres especiais.
7. Atualização de `/students/abc123` por ADM tentando alterar `protocol` ou `createdAt`.
8. Atualização de `/students/abc123` por usuário comum.
9. Leitura (`get` ou `list`) de `/admin_key_proofs` por qualquer usuário (inclusive ADM).
10. Criação de `/admin_emails/novo@teste.com` sem prova atômica em `admin_key_proofs`.
11. Criação de `/admin_emails/novo@teste.com` com `admin_key_proofs` contendo hash SHA-256 incorreto.
12. Acesso ADM com `request.auth.token.email == 'danielecristinasilvasantos@gmail.com'` mas `email_verified == false`.
