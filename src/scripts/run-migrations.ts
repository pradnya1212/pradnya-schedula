import { AppDataSource } from '../config/typeorm.config';

async function runMigrationsNow() {
  try {
    console.log('🔄 Initializing database connection...');
    await AppDataSource.initialize();

    console.log('🔨 Running pending database migrations to create tables...');
    const migrations = await AppDataSource.runMigrations();

    if (migrations.length > 0) {
      console.log(`✅ Successfully executed ${migrations.length} migration(s):`);
      migrations.forEach((m) => console.log(`   - ${m.name}`));
    } else {
      console.log('✅ Database schema is already up to date!');
    }
  } catch (error) {
    console.error('❌ Error executing migrations:', error.message);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

runMigrationsNow();
