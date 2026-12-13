import torch
import torch.nn as nn
import torch.nn.functional as F

class CVAE(nn.Module):

    def __init__(self, latent_dim=128, num_classes=7):
        super().__init__()

        self.latent_dim = latent_dim
        self.num_classes = num_classes

        # Convolutional encoder
        self.encoder = nn.Sequential(

            nn.Conv2d(3, 32, 4, 2, 1),
            nn.ReLU(),

            nn.Conv2d(32, 64, 4, 2, 1),
            nn.BatchNorm2d(64),
            nn.ReLU(),

            nn.Conv2d(64, 128, 4, 2, 1),
            nn.BatchNorm2d(128),
            nn.ReLU(),

            nn.Conv2d(128, 256, 4, 2, 1),
            nn.BatchNorm2d(256),
            nn.ReLU(),

            nn.Flatten()
        )

        # Latent distribution
        self.fc_mu = nn.Linear(
            4096 + num_classes, latent_dim
        )

        self.fc_logvar = nn.Linear(
            4096 + num_classes, latent_dim
        )

        # Decoder input
        self.decoder_input = nn.Linear(
            latent_dim + num_classes, 4096
        )

        # Convolutional decoder
        self.decoder = nn.Sequential(

            nn.ConvTranspose2d(256, 128, 4, 2, 1),
            nn.BatchNorm2d(128),
            nn.ReLU(),

            nn.ConvTranspose2d(128, 64, 4, 2, 1),
            nn.BatchNorm2d(64),
            nn.ReLU(),

            nn.ConvTranspose2d(64, 32, 4, 2, 1),
            nn.BatchNorm2d(32),
            nn.ReLU(),

            nn.ConvTranspose2d(32, 3, 4, 2, 1),
            nn.Sigmoid()
        )

    def encode(self, x, labels):

        y = F.one_hot(labels, self.num_classes).float()

        h = self.encoder(x)

        h = torch.cat([h, y], dim=1)

        return self.fc_mu(h), self.fc_logvar(h)

    def reparameterize(self, mu, logvar, generator=None):

        std = torch.exp(0.5 * logvar)

        eps = torch.randn(
            std.shape,
            device=std.device,
            dtype=std.dtype,
            generator=generator
        )

        return mu + std * eps

    def decode(self, z, labels):

        y = F.one_hot(labels, self.num_classes).float()

        h = torch.cat([z, y], dim=1)

        h = self.decoder_input(h)

        h = h.reshape(-1, 256, 4, 4)

        return self.decoder(h)

    def forward(self, x, labels, generator=None):

        mu, logvar = self.encode(x, labels)

        z = self.reparameterize(mu, logvar, generator)

        reconstruction = self.decode(z, labels)

        return reconstruction, mu, logvar


model = CVAE(
    latent_dim=LATENT_DIM,
    num_classes=NUM_CLASSES
).to(device)

optimizer = torch.optim.Adam(
    model.parameters(),
    lr=LEARNING_RATE
)

print(model)

print(
    "Trainable parameters:",
    sum(p.numel() for p in model.parameters() if p.requires_grad)
)