-- The previous contract stored the demo passwords in plaintext. Hash the two
-- known seeded accounts in place. Other users are left untouched.
UPDATE "User"
SET "password" = 'scrypt$16384$8$1$U5+ZFPEPmF5n6b8aJub4Zw==$ZCBnGuNtL00QhSM7eTXZZ9CKAs/6BG2b0V/zAWVWXO+YrNnnHJRxKKOGlYaMq8+t/qok8sz9BAk5BhDhl1Llzw=='
WHERE "username" = 'admin@prueba.local' AND "password" = 'Admin123!';

UPDATE "User"
SET "password" = 'scrypt$16384$8$1$DABj7YPvrArQysUkMKtJEQ==$BQ079ZxaQAdcVMUMooik34oYWx8c5SWEu8LZeayd39iRxrWVTAKSXesUwvzE1YUZdFiIDgiNUql2aLovnxs+RQ=='
WHERE "username" = 'manager@prueba.local' AND "password" = 'Manager123!';
