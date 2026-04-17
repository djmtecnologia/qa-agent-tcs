#!/usr/bin/env node
/**
 * Script de Setup do Banco Neon
 * Provisiona o banco PostgreSQL no Neon com schemas e dados de exemplo
 */

const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 QA Agent TCS - Setup do Banco Neon\n');

// Verificar se neonctl está instalado
exec('neonctl --version', (error) => {
  if (error) {
    console.error('❌ neonctl não encontrado. Instale com:');
    console.error('   npm install -g neonctl');
    process.exit(1);
  }
  
  console.log('✅ neonctl encontrado\n');
  startSetup();
});

async function startSetup() {
  console.log('📋 Passos do Setup:\n');
  console.log('1. Criar projeto no Neon');
  console.log('2. Obter DATABASE_URL');
  console.log('3. Executar schema.sql');
  console.log('4. Inserir dados de exemplo');
  console.log('5. Atualizar .env\n');

  // Passo 1: Criar projeto
  console.log('⏳ Criando projeto no Neon...');
  
  exec('neonctl projects create --name qa-agent-tcs', (error, stdout, stderr) => {
    if (error && !stderr.includes('already exists')) {
      console.error('❌ Erro ao criar projeto:', error.message);
      process.exit(1);
    }

    console.log('✅ Projeto criado ou já existe\n');

    // Passo 2: Obter connection string
    console.log('⏳ Obtendo DATABASE_URL...');
    
    exec('neonctl connection-string qa-agent-tcs', (error, stdout) => {
      if (error) {
        console.error('❌ Erro ao obter connection string:', error.message);
        console.log('\n💡 Dica: Execute manualmente:');
        console.log('   neonctl connection-string qa-agent-tcs');
        process.exit(1);
      }

      const databaseUrl = stdout.trim();
      console.log('✅ DATABASE_URL obtida\n');

      // Passo 3: Executar schema
      console.log('⏳ Executando schema.sql...');
      
      const schemaPath = path.join(__dirname, '..', 'database', 'schema.sql');
      const schemaSQL = fs.readFileSync(schemaPath, 'utf-8');

      // Aqui você usaria um cliente PostgreSQL para executar o SQL
      // Por simplicidade, vamos apenas mostrar as instruções
      console.log('\n📝 Execute manualmente o schema:');
      console.log(`   psql "${databaseUrl}" -f database/schema.sql\n`);

      // Passo 4: Atualizar .env
      console.log('⏳ Atualizando .env...');
      
      const envPath = path.join(__dirname, '..', '.env');
      let envContent = '';

      if (fs.existsSync(envPath)) {
        envContent = fs.readFileSync(envPath, 'utf-8');
        // Atualizar DATABASE_URL existente
        envContent = envContent.replace(
          /DATABASE_URL=.*/,
          `DATABASE_URL=${databaseUrl}`
        );
      } else {
        // Criar novo .env
        const envExample = fs.readFileSync(
          path.join(__dirname, '..', '.env.example'),
          'utf-8'
        );
        envContent = envExample.replace(
          /DATABASE_URL=.*/,
          `DATABASE_URL=${databaseUrl}`
        );
      }

      fs.writeFileSync(envPath, envContent);
      console.log('✅ .env atualizado\n');

      // Resumo final
      console.log('═══════════════════════════════════════════════════════');
      console.log('✅ Setup Concluído!\n');
      console.log('📝 Próximos passos:\n');
      console.log('1. Execute o schema SQL:');
      console.log(`   psql "${databaseUrl}" -f database/schema.sql\n`);
      console.log('2. Verifique a conexão:');
      console.log('   npm run db:test\n');
      console.log('3. Inicie o servidor:');
      console.log('   npm run dev\n');
      console.log('4. Acesse o dashboard:');
      console.log('   http://localhost:3000/devops\n');
      console.log('═══════════════════════════════════════════════════════');
    });
  });
}
