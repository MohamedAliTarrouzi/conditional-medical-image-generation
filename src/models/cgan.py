import torch
import torch.nn as nn
import torch.nn.functional as F

class Generator(nn.Module):

    def __init__(self, latent_dim=128, num_classes=7):
        super().__init__()

        self.latent_dim = latent_dim
        self.num_classes = num_classes

        self.net = nn.Sequential(

            nn.ConvTranspose2d(
                latent_dim + num_classes, 256,
                4, 1, 0, bias=False
            ),
            nn.BatchNorm2d(256),
            nn.ReLU(True),

            nn.ConvTranspose2d(256, 128, 4, 2, 1, bias=False),
            nn.BatchNorm2d(128),
            nn.ReLU(True),

            nn.ConvTranspose2d(128, 64, 4, 2, 1, bias=False),
            nn.BatchNorm2d(64),
            nn.ReLU(True),

            nn.ConvTranspose2d(64, 32, 4, 2, 1, bias=False),
            nn.BatchNorm2d(32),
            nn.ReLU(True),

            nn.ConvTranspose2d(32, 3, 4, 2, 1),
            nn.Tanh()
        )

    def forward(self, z, labels):

        # One-hot class encoding
        y = F.one_hot(labels, self.num_classes).to(z.dtype)

        # Combine noise and class
        h = torch.cat([z, y], dim=1)

        # Convert to convolutional input
        h = h[:, :, None, None]

        return self.net(h)
    
class Discriminator(nn.Module):

    def __init__(self, num_classes=7):
        super().__init__()

        self.num_classes = num_classes

        self.net = nn.Sequential(

            nn.Conv2d(3 + num_classes, 32, 4, 2, 1),
            nn.LeakyReLU(0.2, inplace=True),

            nn.Conv2d(32, 64, 4, 2, 1, bias=False),
            nn.BatchNorm2d(64),
            nn.LeakyReLU(0.2, inplace=True),

            nn.Conv2d(64, 128, 4, 2, 1, bias=False),
            nn.BatchNorm2d(128),
            nn.LeakyReLU(0.2, inplace=True),

            nn.Conv2d(128, 256, 4, 2, 1, bias=False),
            nn.BatchNorm2d(256),
            nn.LeakyReLU(0.2, inplace=True),

            nn.Conv2d(256, 1, 4, 1, 0)
        )

    def forward(self, images, labels):

        y = F.one_hot(
            labels, self.num_classes
        ).to(images.dtype)

        # Expand class labels into spatial maps
        y = y[:, :, None, None].expand(
            -1, -1,
            images.size(2),
            images.size(3)
        )

        # Combine images and class maps
        h = torch.cat([images, y], dim=1)

        return self.net(h).flatten()
    
