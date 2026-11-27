<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

class HubUpdate extends Mailable implements ShouldQueue
{
    use Queueable;

    public function __construct(public string $heading, public string $messageText) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'CIT ProjectHub: '.$this->heading);
    }

    public function content(): Content
    {
        return new Content(text: 'mail.update');
    }
}
