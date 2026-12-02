<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('feedback_entries', function (Blueprint $table) {
            $table->foreignUuid('challenge_submission_id')->nullable()->index()->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('feedback_entries', function (Blueprint $table) {
            $table->dropConstrainedForeignId('challenge_submission_id');
        });
    }
};
