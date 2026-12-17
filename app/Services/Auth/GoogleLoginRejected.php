<?php

namespace App\Services\Auth;

use RuntimeException;

/**
 * A Google sign-in that was understood but must not log anyone in. The message is safe to show to the visitor.
 */
class GoogleLoginRejected extends RuntimeException {}
