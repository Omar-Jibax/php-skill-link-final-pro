<?php
// c:/xampp/htdocs/student_skill_link/backend/debug_data.php
require_once __DIR__ . '/vendor/autoload.php';
require_once __DIR__ . '/app/core/Autoloader.php';
Autoloader::register();
require_once __DIR__ . '/app/config/config.php';

use App\Repository\ConnectionRepository;

$db = \App\Core\Database::getInstance();
$stmt = $db->query("SELECT * FROM connections LIMIT 10");
$connections = $stmt->fetchAll(\PDO::FETCH_ASSOC);

echo "Total connections in DB (limit 10): " . count($connections) . "\n";
foreach ($connections as $c) {
    print_r($c);
}
