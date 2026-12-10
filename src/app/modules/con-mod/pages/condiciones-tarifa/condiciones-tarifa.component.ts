import { Component, signal } from '@angular/core';
import { ModalComponent } from '../../../../shared/ui/modal/modal.component';
import { PageHeaderComponent } from '../../../../shared/ui/page-header/page-header.component';
import { CONTRATOS_DEMO } from '../../data/contratos-demo';

@Component({
  selector: 'app-condiciones-tarifa',
  standalone: true,
  imports: [PageHeaderComponent, ModalComponent],
  templateUrl: './condiciones-tarifa.component.html',
  styleUrls: ['./condiciones-tarifa.component.css']
})
export class CondicionesTarifaComponent {
  readonly showModal = signal(false);
  readonly selectedContract = signal('');
  readonly contracts = CONTRATOS_DEMO;

  openContractModal(): void {
    this.showModal.set(true);
  }

  closeContractModal(): void {
    this.showModal.set(false);
  }

  selectContract(name: string): void {
    this.selectedContract.set(name);
    this.closeContractModal();
  }
}
