<?php
header('Content-Type: application/json');
$dataDir = __DIR__ . '/rooms';
if (!is_dir($dataDir)) mkdir($dataDir, 0777, true);

$action = $_GET['action'] ?? '';
$pin = preg_replace('/[^0-9]/', '', $_REQUEST['pin'] ?? '');
$roomFile = "$dataDir/$pin.json";

function loadRoom($file) {
    return file_exists($file) ? json_decode(file_get_contents($file), true) : null;
}

function saveRoom($file, $data) {
    file_put_contents($file, json_encode($data, JSON_PRETTY_PRINT), LOCK_EX);
}

if ($action === 'create') {
    $pin = (string)rand(100000, 999999);
    $input = json_decode(file_get_contents('php://input'), true);
    $questions = $input['questions'] ?? [];

    foreach ($questions as &$q) {
        foreach ($q['answers'] as &$a) {
            $a['revealed'] = false;
        }
    }

    $room = [
        'pin' => $pin,
        'currentQuestion' => 0,
        'strikes' => 0,
        'questions' => $questions,
        'players' => [],
        'submissions' => []
    ];
    saveRoom("$dataDir/$pin.json", $room);
    echo json_encode(['status' => 'ok', 'pin' => $pin]);
    exit;
}

$room = loadRoom($roomFile);
if (!$room) {
    echo json_encode(['status' => 'error', 'message' => 'Room not found']);
    exit;
}

if ($action === 'state') {
    echo json_encode(['status' => 'ok', 'room' => $room]);
} elseif ($action === 'join') {
    $name = trim($_POST['name'] ?? 'Student');
    $avatar = trim($_POST['avatar'] ?? '🦊');
    $playerId = uniqid('p_');
    $room['players'][$playerId] = [
        'name' => htmlspecialchars($name),
        'avatar' => htmlspecialchars($avatar),
        'score' => 0
    ];
    saveRoom($roomFile, $room);
    echo json_encode(['status' => 'ok', 'playerId' => $playerId]);
} elseif ($action === 'submit') {
    $playerId = $_POST['playerId'] ?? '';
    $guess = trim($_POST['guess'] ?? '');
    if (!isset($room['players'][$playerId]) || $guess === '') {
        echo json_encode(['status' => 'error']);
        exit;
    }

    $qIdx = $room['currentQuestion'];
    $matchedPoints = 0;
    $alreadyRevealed = false;
    $cleanGuess = strtolower(preg_replace('/[^a-z0-9\s]/i', '', $guess));

    foreach ($room['questions'][$qIdx]['answers'] as &$ans) {
        $options = preg_split('/\s*[\/,]\s*|\s+or\s+/i', $ans['text']);
        $isMatch = false;

        foreach ($options as $opt) {
            $cleanOpt = strtolower(preg_replace('/[^a-z0-9\s]/i', '', trim($opt)));
            if ($cleanOpt === '') continue;

            if ($cleanGuess === $cleanOpt || (strlen($cleanGuess) >= 4 && levenshtein($cleanGuess, $cleanOpt) <= 1)) {
                $isMatch = true;
                break;
            }
        }

        $fullClean = strtolower(preg_replace('/[^a-z0-9\s]/i', '', $ans['text']));
        if ($cleanGuess === $fullClean) {
            $isMatch = true;
        }

        if ($isMatch) {
            if ($ans['revealed']) {
                $alreadyRevealed = true;
            } else {
                $ans['revealed'] = true;
                $matchedPoints = (int)$ans['points'];
                $room['players'][$playerId]['score'] += $matchedPoints;
            }
            break;
        }
    }

    $room['submissions'][] = [
        'playerId' => $playerId,
        'name' => $room['players'][$playerId]['name'],
        'guess' => htmlspecialchars($guess),
        'points' => $matchedPoints,
        'time' => date('H:i:s')
    ];

    saveRoom($roomFile, $room);
    echo json_encode([
        'status' => 'ok',
        'points' => $matchedPoints,
        'alreadyRevealed' => $alreadyRevealed
    ]);
} elseif ($action === 'host_action') {
    $cmd = $_POST['cmd'] ?? '';
    $qIdx = $room['currentQuestion'];

    if ($cmd === 'reveal') {
        $aIdx = (int)$_POST['index'];
        $room['questions'][$qIdx]['answers'][$aIdx]['revealed'] = !$room['questions'][$qIdx]['answers'][$aIdx]['revealed'];
    } elseif ($cmd === 'strike') {
        $room['strikes'] = min(3, $room['strikes'] + 1);
    } elseif ($cmd === 'clear_strikes') {
        $room['strikes'] = 0;
    } elseif ($cmd === 'next') {
        if ($qIdx + 1 < count($room['questions'])) {
            $room['currentQuestion']++;
            $room['strikes'] = 0;
            $room['submissions'] = [];
        }
    } elseif ($cmd === 'award_manual') {
        $pid = $_POST['playerId'] ?? '';
        $pts = (int)($_POST['points'] ?? 0);
        if (isset($room['players'][$pid])) {
            $room['players'][$pid]['score'] += $pts;
        }
    }

    saveRoom($roomFile, $room);
    echo json_encode(['status' => 'ok', 'room' => $room]);
}
