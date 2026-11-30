const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const tablesInOrder = [
    'users',
    'customer_profiles',
    'provider_profiles',
    'addresses',
    'categories',
    'services',
    'provider_services',
    'service_requests',
    'service_request_images',
    'service_request_providers',
    'quotations',
    'bookings',
    'wallets',
    'wallet_transactions',
    'reviews',
    'conversations',
    'conversation_participants',
    'messages',
    'notifications',
    'push_subscriptions',
    'user_account_blocks',
    'account_reactivation_requests',
    'provider_availability',
    'provider_availability_overrides',
    'provider_verification_documents',
    'provider_verification_files',
    'support_tickets',
    'support_ticket_messages',
    'knowledge_base',
    'ai_chat_sessions',
    'ai_chat_messages',
    'ai_usage_records',
    'subscription_features',
    'subscription_plans',
    'subscription_plan_features',
    'subscriptions',
    'subscription_payments'
];

async function restore() {
    const backupFile = path.join(__dirname, 'database_backup.json');
    if (!fs.existsSync(backupFile)) {
        console.error('Backup file database_backup.json not found!');
        process.exit(1);
    }

    const backup = JSON.parse(fs.readFileSync(backupFile, 'utf-8'));
    console.log(`Loaded backup exported at: ${backup.exportedAt}`);

    const client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
    console.log('Connected to target database.');

    const userAddressUpdates = [];
    let totalInserted = 0;

    for (const table of tablesInOrder) {
        const rows = backup.tables[table] || [];
        if (rows.length === 0) continue;

        let tableInserted = 0;
        for (const row of rows) {
            const keys = Object.keys(row);
            let values = Object.values(row);

            if (table === 'users' && row.current_address_id) {
                userAddressUpdates.push({ id: row.id, addressId: row.current_address_id });
                const addrIdx = keys.indexOf('current_address_id');
                if (addrIdx !== -1) {
                    values[addrIdx] = null;
                }
            }

            values = values.map((v) => {
                if (typeof v === 'object' && v !== null && !(v instanceof Date)) {
                    return JSON.stringify(v);
                }
                return v;
            });

            const cols = keys.map((k) => `"${k}"`).join(', ');
            const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');

            const query = `INSERT INTO "${table}" (${cols}) VALUES (${placeholders}) ON CONFLICT DO NOTHING;`;
            try {
                const res = await client.query(query, values);
                if (res.rowCount > 0) {
                    tableInserted += res.rowCount;
                    totalInserted += res.rowCount;
                }
            } catch (err) {
                console.error(`Error inserting into ${table}:`, err.message);
            }
        }
        console.log(`Table ${table}: inserted ${tableInserted}/${rows.length} rows`);
    }

    if (userAddressUpdates.length > 0) {
        console.log(`Applying ${userAddressUpdates.length} user address links...`);
        for (const item of userAddressUpdates) {
            try {
                await client.query('UPDATE "users" SET "current_address_id" = $1 WHERE "id" = $2;', [item.addressId, item.id]);
            } catch (err) {
                console.error(`Error updating user ${item.id} address:`, err.message);
            }
        }
    }

    console.log(`\nSUCCESS: Finished restore. Total rows inserted: ${totalInserted}`);
    await client.end();
}

restore().catch((e) => {
    console.error('Fatal restore error:', e);
    process.exit(1);
});
